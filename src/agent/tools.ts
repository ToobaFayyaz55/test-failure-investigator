import type { Evidence, NetworkRequest } from '../evidence/types.ts';
import type { KnowledgeStore } from '../knowledge/store.ts';
import type { ToolDefinition } from './model.ts';

type Arguments = Record<string, unknown>;

/**
 * What the agent can look at. Every tool only reads. The agent cannot run code, change files or reach the
 * shop, so text inside the evidence (a web page is untrusted input) cannot make it do harm.
 */
export class Toolbox {
  private readonly evidence: Evidence;
  private readonly knowledge: KnowledgeStore;
  /** Bugs that a search has returned. The verdict may only name one of these. */
  readonly seenBugs = new Set<string>();
  searchedBugs = false;

  constructor(evidence: Evidence, knowledge: KnowledgeStore) {
    this.evidence = evidence;
    this.knowledge = knowledge;
  }

  async run(name: string, args: Arguments): Promise<string> {
    switch (name) {
      case 'read_request': return this.readRequest(Number(args.number));
      case 'read_page': return this.readPage();
      case 'read_source': return this.readSource(String(args.file), Number(args.from) || 1, Number(args.to) || Infinity);
      case 'search_known_bugs': return this.searchBugs(String(args.query ?? ''));
      case 'search_shop_rules': return this.searchRules(String(args.query ?? ''));
      default: return `There is no tool called "${name}".`;
    }
  }

  private readRequest(number: number): string {
    const request = this.evidence.network?.[number - 1];
    if (!request) return `There is no request #${number}. The numbers are in the list you were given.`;
    return [
      `${request.method} ${request.url} -> ${outcome(request)}`,
      `Sent: ${request.requestBody ?? 'no body'}`,
      `Received: ${request.responseBody ?? 'no body was recorded'}`,
    ].join('\n');
  }

  private readPage(): string {
    return this.evidence.page ?? 'No page snapshot exists for this failure.';
  }

  private readSource(file: string, from: number, to: number): string {
    const names = Object.keys(this.evidence.sources);
    const name = names.find((n) => n === file) ?? names.find((n) => n.endsWith(file.replace(/^[./]+/, '')));
    if (!name) return `There is no file "${file}". Files: ${names.join(', ')}`;
    return numbered(this.evidence.sources[name], from, to);
  }

  private async searchBugs(query: string): Promise<string> {
    this.searchedBugs = true;
    const found = await this.knowledge.search(query, 'bug');
    for (const { id } of found) this.seenBugs.add(id);
    return found.map((e) => `${e.id}: ${e.title}\n${afterSteps(e.text)}`).join('\n\n') || 'Nothing found.';
  }

  private async searchRules(query: string): Promise<string> {
    const found = await this.knowledge.search(query, 'rule', 2);
    return found.map((e) => `${e.title}\n${e.text}`).join('\n\n') || 'Nothing found.';
  }
}

export function listRequests({ network, console }: Evidence): string {
  if (!network) return 'No trace was kept, so the requests are unknown.';
  const lines = network.map((r, i) => `#${i + 1} ${r.method} ${r.url.slice(0, 200)} -> ${outcome(r)} (${r.durationMs} ms)`);
  // The start and the end of a long list matter most: the setup, and what happened just before the failure.
  if (lines.length > 30) lines.splice(10, lines.length - 30, `... ${lines.length - 30} more, read_request shows them too`);
  const messages = [...new Set(console)];
  return `${lines.join('\n') || 'The test made no requests.'}\nConsole errors: ${messages.length ? `\n${messages.join('\n')}` : 'none'}`;
}

const outcome = (r: NetworkRequest) => (r.status > 0 ? String(r.status) : `no answer (${r.failure ?? 'the request was still open'})`);

/** Steps make a bug entry long; what was expected and what happened is enough to compare. */
const afterSteps = (text: string) => text.slice(Math.max(0, text.indexOf('**Expected:**')));

export function numbered(text: string, from = 1, to = Infinity): string {
  return text.split('\n')
    .map((line, i) => `${String(i + 1).padStart(3)} | ${line}`)
    .slice(from - 1, to)
    .join('\n');
}

const tool = (name: string, description: string, properties: Record<string, unknown> = {}, required = Object.keys(properties)): ToolDefinition => ({
  type: 'function',
  function: { name, description, parameters: { type: 'object', properties, required } },
});
const text = (description: string) => ({ type: 'string', description });

export const SUBMIT = 'submit_verdict';

export const toolDefinitions: ToolDefinition[] = [
  tool('read_request', 'Shows what one request sent and received.', { number: { type: 'integer', description: 'The number from the list of requests.' } }),
  tool('read_page', 'Shows what was on the page when the test failed, as an accessibility tree.'),
  tool('read_source', 'Shows a file of the test project with line numbers.',
    { file: text('A file name from the list you were given.'), from: { type: 'integer', description: 'First line.' }, to: { type: 'integer', description: 'Last line.' } }, ['file']),
  tool('search_known_bugs', 'Searches the bugs that are already reported. Describe the wrong behaviour in a few words.', { query: text('For example: "sorting by price is reversed".') }),
  tool('search_shop_rules', 'Searches for more rules of how the shop is meant to behave, if those you were given do not cover the question.', { query: text('For example: "minimum age".') }),
  tool(SUBMIT, 'Ends the investigation with your conclusion.', {
    // The explanation comes first on purpose: the model writes in this order, so the cause follows from it.
    summary: text('What went wrong and why, in two or three plain sentences.'),
    must_change: { type: 'string', enum: ['shop', 'test_project', 'environment', 'unknown'], description: 'What has to be changed so that the test passes for the right reason.' },
    cause: { type: 'string', enum: ['product_bug', 'test_bug', 'environment', 'unclear'], description: 'shop: product_bug. test_project: test_bug. environment: environment. unknown: unclear.' },
    known_bug: text('The id of a known bug that describes this same behaviour, such as "BUG-15", or "none".'),
    confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
    quotes: { type: 'array', items: { type: 'string' }, description: 'One to three short exact quotes from the evidence that prove it. Copy them character by character.' },
    next_step: text('What a person should do now, in one sentence.'),
    bug_report: {
      type: 'object',
      description: 'Only for a product bug that is not known yet.',
      properties: { title: { type: 'string' }, steps: { type: 'array', items: { type: 'string' } }, expected: { type: 'string' }, actual: { type: 'string' } },
      required: ['title', 'steps', 'expected', 'actual'],
    },
  }, ['summary', 'must_change', 'cause', 'known_bug', 'confidence', 'quotes', 'next_step']),
];

export const submitDefinition = toolDefinitions.find((t) => t.function.name === SUBMIT)!;
