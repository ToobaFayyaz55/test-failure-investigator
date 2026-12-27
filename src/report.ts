import type { Evidence } from './evidence/types.ts';
import { CAUSE_NAMES, type Verdict } from './verdict.ts';

export interface Finding { evidence: Evidence; verdict: Verdict; verified: boolean; steps: string[] }

/** The report for people: a table to scan, then one section per failure. */
export function renderReport(findings: Finding[], method: string): string {
  const rows = findings.map(({ evidence, verdict }, i) =>
    `| ${i + 1} | ${cell(evidence.test.title)} (${evidence.test.project}) | ${CAUSE_NAMES[verdict.cause]} | ${verdict.knownBug ?? ''} | ${verdict.confidence} |`);
  return [
    '# Why the tests failed',
    `${findings.length} failed ${findings.length === 1 ? 'test' : 'tests'}. Method: ${method}. These are suggestions: check them before you act.`,
    ['| | Test | Cause | Known bug | Confidence |', '|---|---|---|---|---|', ...rows].join('\n'),
    ...findings.map(section),
  ].join('\n\n') + '\n';
}

function section({ evidence, verdict, verified, steps }: Finding, index: number): string {
  const { bugReport } = verdict;
  return [
    `## ${index + 1}. ${evidence.test.title}`,
    `**${CAUSE_NAMES[verdict.cause]}**${verdict.knownBug ? `, already reported as ${verdict.knownBug}` : ''}. Confidence: ${verdict.confidence}.`,
    verified ? '' : '> The quotes below could not all be found in the evidence. Treat this result with care.',
    verdict.summary,
    verdict.quotes.length ? `Evidence:\n\n${verdict.quotes.map((q) => fence(q)).join('\n\n')}` : '',
    `**Next step:** ${verdict.nextStep}`,
    bugReport && [
      '### Draft bug report', `**${bugReport.title}**`,
      bugReport.steps.map((step, i) => `${i + 1}. ${step.replace(/^\d+[.)]\s*/, '')}`).join('\n'),
      `**Expected:** ${bugReport.expected}`, `**Actual:** ${bugReport.actual}`,
    ].join('\n\n'),
    steps.length ? `<details><summary>What was looked at</summary>\n\n${steps.map((s) => `- ${s}`).join('\n')}\n\n</details>` : '',
  ].filter(Boolean).join('\n\n');
}

const cell = (text: string) => text.replaceAll('|', '\\|').replaceAll('\n', ' ');
/** A fence longer than any run of backticks in the text, so that a quote cannot break out of it. */
const fence = (text: string) => {
  const marks = '`'.repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map((m) => m[0].length + 1)));
  return `${marks}text\n${text}\n${marks}`;
};
