import type { Evidence } from '../evidence/types.ts';
import type { KnowledgeStore } from '../knowledge/store.ts';
import { CAUSES, type Cause, type Verdict } from '../verdict.ts';
import type { Message, Model } from './model.ts';
import { firstMessage, instructions } from './prompt.ts';
import { SUBMIT, submitDefinition, Toolbox, toolDefinitions } from './tools.ts';

export interface Investigation {
  verdict: Verdict;
  /** False if the model kept giving quotes that do not appear in the evidence. */
  verified: boolean;
  /** The tools that were used, in order. */
  steps: string[];
  modelCalls: number;
  inputTokens: number;
  outputTokens: number;
}

/** Calls in which the model may look at evidence. The calls after that are for the verdict and its corrections. */
const MAX_LOOKS = 7;
const MAX_REJECTIONS = 2;
const MAX_CALLS = MAX_LOOKS + 1 + MAX_REJECTIONS;

/**
 * The agent loop. The model asks for a tool, gets the result, and decides what to look at next,
 * until it submits a verdict. The program checks that verdict before accepting it.
 */
export async function investigate(evidence: Evidence, knowledge: KnowledgeStore, model: Model): Promise<Investigation> {
  const toolbox = new Toolbox(evidence, knowledge);
  // Nearly every case needs the rules, so the closest ones are there from the start. That saves a call.
  const rules = await knowledge.search(evidence.test.title, 'rule', 2);
  const messages: Message[] = [
    { role: 'system', content: instructions },
    { role: 'user', content: firstMessage(evidence, rules, knowledge.general) },
  ];
  /** Everything the model has been shown. Quotes must come from here. */
  const shown = [messages[1].content as string];
  const result = { steps: [] as string[], modelCalls: 0, inputTokens: 0, outputTokens: 0 };
  let rejections = 0;
  let last: Verdict | null = null;

  while (result.modelCalls < MAX_CALLS) {
    // Near the end only the verdict is left to choose. Otherwise a careful model keeps looking and never answers.
    const mustDecide = result.modelCalls >= MAX_LOOKS;
    const reply = await model.chat(messages, mustDecide ? [submitDefinition] : toolDefinitions, mustDecide);
    result.modelCalls++;
    result.inputTokens += reply.inputTokens;
    result.outputTokens += reply.outputTokens;
    messages.push(reply.message);

    const calls = reply.message.tool_calls ?? [];
    if (!calls.length) {
      messages.push({ role: 'user', content: `Use a tool. When you know enough, call ${SUBMIT}.` });
      continue;
    }

    for (const call of calls) {
      const { name } = call.function;
      const args = parseArguments(call.function.arguments);
      let answer: string;

      if (!args) {
        answer = 'The arguments were not valid JSON. Try again.';
      } else if (name === SUBMIT) {
        const { verdict, problems } = check(args, shown.join('\n'), toolbox.seenBugs, toolbox.searchedBugs);
        result.steps.push(problems.length ? `${name} (rejected)` : name);
        last = verdict ?? last;
        if (verdict && !problems.length) return { verdict, verified: true, ...result };
        if (verdict && ++rejections > MAX_REJECTIONS) return { verdict, verified: false, ...result };
        answer = `Not accepted. ${problems.join(' ')} Correct this and submit again.`;
      } else {
        result.steps.push(describe(name, args));
        answer = await toolbox.run(name, args);
        shown.push(answer);
        if (result.modelCalls === MAX_LOOKS) answer += `\n\nThat was the last look. Now call ${SUBMIT}.`;
      }
      messages.push({ role: 'tool', tool_call_id: call.id, content: answer });
    }
  }

  return { verdict: last ?? noVerdict, verified: false, ...result };
}

/** Checks a verdict without trusting the model: known values, quotes that exist, a bug that was really found. */
export function check(args: Record<string, unknown>, shown: string, seenBugs: Set<string>, searchedBugs = true): { verdict: Verdict | null; problems: string[] } {
  const cause = args.cause as Cause;
  if (!CAUSES.includes(cause)) return { verdict: null, problems: [`cause must be one of: ${CAUSES.join(', ')}.`] };

  const problems: string[] = [];
  const quotes = (Array.isArray(args.quotes) ? args.quotes : [args.quotes]).filter(Boolean).map(String);
  const evidence = plain(shown);
  const missing = quotes.filter((quote) => !evidence.includes(plain(quote)));
  if (missing.length) problems.push(`These quotes are not in the evidence you were shown: ${missing.map((q) => JSON.stringify(q)).join(', ')}.`);
  if (!quotes.length && cause !== 'unclear') problems.push('Give at least one quote from the evidence.');

  // Asked in two ways, the same conclusion must come out. A contradiction means that the model mixed them up.
  const expected = { shop: 'product_bug', test_project: 'test_bug', environment: 'environment', unknown: 'unclear' }[String(args.must_change)];
  if (expected && expected !== cause) problems.push(`must_change "${args.must_change}" contradicts the cause ${cause}. Decide which one is right.`);

  const named = String(args.known_bug ?? 'none').match(/[A-Z]+-\d+/)?.[0] ?? null;
  if (named && !seenBugs.has(named)) problems.push(`${named} did not come up in search_known_bugs. Search for it first, or use "none".`);
  if (!named && cause === 'product_bug' && !searchedBugs) problems.push('Use search_known_bugs once to see whether this bug is already reported.');
  if (named && cause !== 'product_bug') problems.push('A known bug only fits the cause product_bug.');

  const report = args.bug_report as Partial<NonNullable<Verdict['bugReport']>> | undefined;
  if (!named && cause === 'product_bug' && !report?.title) problems.push('A bug that is not known yet needs a bug_report.');

  return {
    verdict: {
      cause,
      knownBug: cause === 'product_bug' ? named : null,
      confidence: ['low', 'medium', 'high'].includes(args.confidence as string) ? (args.confidence as Verdict['confidence']) : 'low',
      summary: String(args.summary ?? ''),
      quotes,
      nextStep: String(args.next_step ?? ''),
      bugReport: cause === 'product_bug' && !named && report?.title
        ? { title: String(report.title), steps: (report.steps ?? []).map(String), expected: String(report.expected ?? ''), actual: String(report.actual ?? '') }
        : null,
    },
    problems,
  };
}

/** Line numbers, spacing and kinds of quotation marks may differ in a quote; the words may not. */
const plain = (text: string) => text
  .replace(/^\s*>?\s*\d+ \| ?/gm, '')
  .replace(/\\"/g, '"')
  .replace(/[“”]/g, '"')
  .replace(/[‘’]/g, "'")
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase();

function parseArguments(json: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(json || '{}');
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

const describe = (name: string, args: Record<string, unknown>) => {
  const values = Object.values(args).join(', ');
  return values ? `${name}: ${values}` : name;
};

const noVerdict: Verdict = {
  cause: 'unclear', knownBug: null, confidence: 'low', quotes: [], bugReport: null,
  summary: 'The model did not reach a conclusion.',
  nextStep: 'Look at the trace by hand.',
};
