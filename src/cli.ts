import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { investigate } from './agent/investigate.ts';
import { DailyLimitError, ModelClient, RefusedError } from './agent/model.ts';
import { applyRules } from './baseline/rules.ts';
import { readConfig } from './config.ts';
import { readReport } from './evidence/playwright.ts';
import { openKnowledge } from './knowledge/open.ts';
import { renderReport, type Finding } from './report.ts';

const usage = `Usage: npm run investigate -- <results.json> [--out <folder>] [--rules-only]

  results.json   Playwright's JSON report: npx playwright test --reporter=json
  --out          where to write report.md and report.json (default: investigation)
  --rules-only   no AI, no API key: only simple rules`;

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { out: { type: 'string', default: 'investigation' }, 'rules-only': { type: 'boolean', default: false } },
  });
  const [path] = positionals;
  if (!path || !existsSync(path)) {
    console.error(path ? `${path} does not exist.\n\n${usage}` : usage);
    process.exitCode = 2;
    return;
  }

  const failures = readReport(path);
  if (!failures.length) return console.log('No failed tests in this report.');

  const findings: Finding[] = [];
  let method = 'simple rules, without AI';

  if (values['rules-only']) {
    const knowledge = await openKnowledge();
    for (const evidence of failures) {
      findings.push({ evidence, verdict: applyRules(evidence, knowledge), verified: true, steps: [] });
    }
  } else {
    const config = readConfig();
    const client = new ModelClient(config);
    const knowledge = await openKnowledge({ client, embeddingModel: config.embeddingModel });
    method = `AI agent with ${config.model}`;
    for (const [i, evidence] of failures.entries()) {
      console.log(`[${i + 1}/${failures.length}] ${evidence.test.title}`);
      try {
        const { verdict, verified, steps } = await investigate(evidence, knowledge, client);
        console.log(`    ${verdict.cause}${verdict.knownBug ? ` (${verdict.knownBug})` : ''}: ${verdict.summary}`);
        findings.push({ evidence, verdict, verified, steps });
      } catch (error) {
        if (error instanceof RefusedError) throw error;
        if (!(error instanceof DailyLimitError)) {
          console.error(`    Skipped: ${(error as Error).message}`);
          process.exitCode = 1;
          continue;
        }
        console.error('\nThe free daily limit is used up. The report contains the failures up to here.');
        process.exitCode = 1;
        break;
      }
    }
  }

  mkdirSync(values.out, { recursive: true });
  writeFileSync(join(values.out, 'report.md'), renderReport(findings, method));
  writeFileSync(join(values.out, 'report.json'), JSON.stringify(
    findings.map(({ evidence, ...rest }) => ({ id: evidence.id, test: evidence.test, ...rest })), null, 2));
  console.log(`\n${findings.length} investigated. Report: ${join(values.out, 'report.md')}`);
}

main().catch((error: Error) => {
  console.error(`[ERROR] ${error.message}`);
  process.exitCode = 1;
});
