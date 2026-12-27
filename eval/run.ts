/**
 * Lets the agent work on the labelled cases and saves every verdict. Finished cases are skipped,
 * so a run that stops at the daily limit can go on the next day.
 *
 *   npm run eval                    the 36 test cases
 *   npm run eval -- --split dev     the cases that may be used for improving the prompt
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { investigate } from '../src/agent/investigate.ts';
import { DailyLimitError, ModelClient, RefusedError } from '../src/agent/model.ts';
import { readConfig } from '../src/config.ts';
import { openKnowledge } from '../src/knowledge/open.ts';
import { caseNames, here, labels, readCase, readResults, type Result } from './shared.ts';

const { values } = parseArgs({
  options: { split: { type: 'string', default: 'test' }, name: { type: 'string' }, only: { type: 'string' } },
});

try {
  const config = readConfig();
  const client = new ModelClient(config);
  const run = values.name ?? config.model.replace(/[^\w.-]+/g, '-');
  const dir = join(here, 'results', run);
  mkdirSync(dir, { recursive: true });

  const done = readResults(run);
  const names = values.only?.split(',') ?? caseNames(values.split);
  const todo = names.filter((name) => !done[name]);
  console.log(`${config.model}: ${names.length} cases, ${names.length - todo.length} already done`);
  const knowledge = await openKnowledge({ client, embeddingModel: config.embeddingModel });

  for (const [i, name] of todo.entries()) {
    const started = Date.now();
    let result: Result;
    try {
      result = { ...(await investigate(readCase(name), knowledge, client)), seconds: 0 };
    } catch (error) {
      if (error instanceof DailyLimitError || error instanceof RefusedError) throw error;
      // One bad answer must not end the run. The case stays open and is tried again next time.
      console.log(`[${i + 1}/${todo.length}] ${name} not finished: ${(error as Error).message.slice(0, 200)}`);
      process.exitCode = 1;
      continue;
    }
    result.seconds = Math.round((Date.now() - started) / 1000);
    writeFileSync(join(dir, `${name}.json`), JSON.stringify(result, null, 2) + '\n');
    const right = result.verdict.cause === labels[name].cause;
    console.log(`[${i + 1}/${todo.length}] ${name} ${right ? 'right' : `WRONG (${labels[name].cause})`}: ${result.verdict.cause} ${result.verdict.knownBug ?? ''} ${result.seconds}s, ${result.modelCalls} calls`);
  }
  console.log(process.exitCode ? 'Some cases are not finished. Run the same command again for them.' : 'Done. Now run: npm run eval:report');
} catch (error) {
  console.error(error instanceof DailyLimitError
    ? 'The free daily limit is used up. Finished cases are saved. Run the same command again tomorrow.'
    : `[ERROR] ${(error as Error).message}`);
  process.exitCode = 1;
}
