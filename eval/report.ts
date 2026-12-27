/** Compares the rules with every saved agent run and writes eval/RESULTS.md. Needs no API key. */
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyRules } from '../src/baseline/rules.ts';
import { openKnowledge } from '../src/knowledge/open.ts';
import { CAUSES, CAUSE_NAMES } from '../src/verdict.ts';
import { score, type Answer, type Score } from './score.ts';
import { caseNames, here, labels, readCase, readResults } from './shared.ts';

const knowledge = await openKnowledge();
const rules = (split: string) => answersFor(caseNames(split), (name) => applyRules(readCase(name), knowledge));
const answersFor = (names: string[], answer: (name: string) => Answer | undefined) =>
  Object.fromEntries(names.flatMap((name) => { const a = answer(name); return a ? [[name, a] as const] : []; }));

const testCases = caseNames('test');
const resultsDir = join(here, 'results');
const runs = existsSync(resultsDir) ? readdirSync(resultsDir).sort() : [];

const columns: { name: string; answers: Record<string, Answer>; score: Score }[] = [
  { name: 'Always "product bug"', answers: answersFor(testCases, () => ({ cause: 'product_bug', knownBug: null })) },
  { name: 'Simple rules', answers: rules('test') },
  ...runs.map((run) => {
    const results = readResults(run);
    return { name: `Agent, ${run}`, answers: answersFor(testCases, (name) => results[name]?.verdict) };
  }).filter((column) => Object.keys(column.answers).length),
].map((column) => ({ ...column, score: score(column.answers, labels) }));

const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '-');
const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');

const mistakes = columns.filter((c) => c.name.startsWith('Agent')).map(({ name, answers }) => {
  const wrong = Object.keys(answers).filter((n) => answers[n].cause !== labels[n].cause || answers[n].knownBug !== labels[n].knownBug);
  return `### ${name}\n\n` + (wrong.length ? table(['Case', 'Failed test', 'Right answer', 'Agent'], wrong.map((n) => [
    n, readCase(n).test.title.replaceAll('|', '\\|'), describe(labels[n]), describe(answers[n]),
  ])) : 'None.');
});
function describe({ cause, knownBug }: Answer) { return CAUSE_NAMES[cause] + (knownBug ? `, ${knownBug}` : ''); }

const usage = runs.flatMap((run) => {
  const results = Object.entries(readResults(run)).filter(([name]) => labels[name]?.split === 'test').map(([, r]) => r);
  if (!results.length) return [];
  const average = (pick: (r: (typeof results)[number]) => number) => Math.round(results.reduce((sum, r) => sum + pick(r), 0) / results.length);
  return [[run, String(average((r) => r.modelCalls)), String(average((r) => r.inputTokens)), String(average((r) => r.outputTokens)),
    `${average((r) => r.seconds)} s`, `${results.filter((r) => r.verified).length} of ${results.length}`]];
});

const markdown = `# Results

Written by \`npm run eval:report\`. ${testCases.length} test cases, none of which were used to write the rules or the prompt. How they were made: [docs/evaluation.md](../docs/evaluation.md).

## Was the cause right?

${table(['Method', 'Cases', 'Right', 'Accuracy', '95% interval'], columns.map(({ name, score: s }) => [
  name, String(s.cases), String(s.correct), percent(s.correct, s.cases), `${percent(s.interval[0], 1)} to ${percent(s.interval[1], 1)}`]))}

## Per cause: found, and how often the claim was right

${table(['Cause', 'Cases', ...columns.slice(1).map((c) => c.name)], CAUSES.map((cause) => [
  CAUSE_NAMES[cause], String(testCases.filter((n) => labels[n].cause === cause).length),
  ...columns.slice(1).map(({ score: { perCause } }) => `${perCause[cause].found} of ${perCause[cause].cases} found, ${perCause[cause].found} of ${perCause[cause].claimed} claims right`)]))}

## Known bugs

${table(['Method', 'Linked to the right known bug', 'Wrong links'], columns.slice(1).map(({ name, score: s }) => [name, `${s.linked} of ${s.linkable}`, String(s.wrongLinks)]))}
${usage.length ? `
## Effort per case (average)

${table(['Run', 'Model calls', 'Tokens read', 'Tokens written', 'Time', 'Quotes verified'], usage)}

## Mistakes

${mistakes.join('\n\n')}
` : ''}`;

writeFileSync(join(here, 'RESULTS.md'), markdown);
console.log(markdown);
const dev = score(rules('dev'), labels);
console.log(`(Rules on the ${dev.cases} dev cases: ${dev.correct} right)`);
