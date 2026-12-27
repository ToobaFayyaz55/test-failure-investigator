/**
 * Builds eval/cases from the faults: apply one fault, run the tests, keep the evidence of one failure, undo.
 *
 *   node --experimental-strip-types lab/make-cases.ts --tests ../toolshop-playwright-tests [--only P01,T03]
 *
 * Needs Docker and a running private shop ("npm run shop:start" in the tests project).
 * The tests project itself is never changed: every run works on a copy.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { readReport } from '../src/evidence/playwright.ts';
import { faults, type Fault } from './faults.ts';

const { values } = parseArgs({ options: { tests: { type: 'string' }, only: { type: 'string' } } });
if (!values.tests) throw new Error('Say where the Playwright project is: --tests <folder>');

const testsDir = resolve(values.tests);
const compose = `docker compose -f "${join(testsDir, 'shop/docker-compose.yml')}"`;
const casesDir = resolve(import.meta.dirname, '../eval/cases');
const labelsFile = resolve(import.meta.dirname, '../eval/labels.json');

const sh = (command: string, env: Record<string, string> = {}) =>
  execFileSync('sh', ['-c', command], { encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
const shop = (command: string) => sh(command.replaceAll('$SHOP', compose));

const containers = { api: ['laravel-api', '/var/www'], web: ['angular-ui', '/app'] } as const;

/** Case names must not give away the cause, so they are numbers from a fixed shuffle. */
function caseName(fault: Fault): string {
  const order = faults.map((f) => f.id).sort((a, b) => scramble(a) - scramble(b));
  return `case-${String(order.indexOf(fault.id) + 1).padStart(2, '0')}`;
}
const scramble = (id: string) => [...`${id}*${id}`].reduce((hash, c) => (hash * 31 + c.charCodeAt(0) * 7919) % 100_003, 17);

async function makeCase(fault: Fault) {
  const work = mkdtempSync(join(tmpdir(), 'lab-'));
  cpSync(testsDir, work, { recursive: true, filter: (path) => !/node_modules|test-results|playwright-report|\.git$|\.env$/.test(path) });
  symlinkSync(join(testsDir, 'node_modules'), join(work, 'node_modules'));
  const undo: (() => void)[] = [];

  try {
    for (const edit of fault.edits ?? []) {
      if (edit.in === 'tests') {
        const file = join(work, edit.file);
        writeFileSync(file, change(readFileSync(file, 'utf8'), edit));
      } else {
        const [name, dir] = containers[edit.in];
        const target = `${name}:${dir}/${edit.file}`;
        const local = join(work, 'edited-file');
        shop(`$SHOP cp "${target}" "${local}"`);
        const original = readFileSync(local, 'utf8');
        const write = (text: string) => {
          writeFileSync(local, text);
          // Written through the shell so the file keeps its owner and rights.
          shop(`$SHOP exec -T ${name} sh -c 'cat > "${dir}/${edit.file}"' < "${local}"`);
        };
        undo.push(() => write(original));
        write(change(original, edit));
      }
    }
    await applyShopEdits(fault);

    if (fault.before) {
      if (fault.after) undo.push(() => shop(fault.after!));
      shop(fault.before);
    }

    const report = join(work, 'results.json');
    const run = spawnSync('sh', ['-c', `npx playwright test ${fault.run} --reporter=json`], {
      cwd: work,
      encoding: 'utf8',
      env: {
        ...process.env,
        BASE_URL: 'http://localhost:4200',
        API_URL: 'http://localhost:8091',
        ...fault.env,
        PLAYWRIGHT_JSON_OUTPUT_FILE: report,
      },
    });
    if (!existsSync(report)) throw new Error(`Playwright wrote no report:\n${run.stdout}\n${run.stderr}`);

    const evidence = readReport(report).find((e) =>
      e.test.title.includes(fault.pick) && e.test.project === (fault.project ?? 'chromium'));
    if (!evidence) throw new Error('The planned test did not fail');

    evidence.id = caseName(fault);
    if (fault.drop?.includes('trace')) evidence.network = evidence.console = null;
    if (fault.drop?.includes('page')) evidence.page = null;

    mkdirSync(casesDir, { recursive: true });
    writeFileSync(join(casesDir, `${evidence.id}.json`), JSON.stringify(evidence, null, 1) + '\n');
    return evidence;
  } finally {
    for (const step of undo.reverse()) step();
    await applyShopEdits(fault);
    rmSync(work, { recursive: true, force: true });
  }
}

function change(text: string, { file, find, replace }: { file: string; find: string; replace: string }): string {
  if (text.split(find).length !== 2) throw new Error(`"${find}" must appear exactly once in ${file}`);
  return text.replace(find, () => replace);
}

/** PHP keeps compiled files in memory, and the website is rebuilt after a change. Waits for both. */
async function applyShopEdits(fault: Fault) {
  const places = new Set(fault.edits?.map((edit) => edit.in));
  if (places.has('api')) {
    shop('$SHOP exec -T laravel-api sh -c "kill -USR2 1; rm -rf storage/framework/cache/data/*"');
    await sleep(2000);
  }
  if (places.has('web')) await sleep(9000);
}
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

const only = values.only?.split(',');
for (const fault of faults.filter((f) => !only || only.includes(f.id))) {
  const started = Date.now();
  try {
    const { id, error } = await makeCase(fault);
    console.log(`${fault.id} ${id} ${Math.round((Date.now() - started) / 1000)}s  ${error.message.split('\n').filter(Boolean).slice(0, 4).join(' | ').slice(0, 220)}`);
  } catch (error) {
    console.log(`${fault.id} FAILED ${(error as Error).message.slice(0, 700)}`);
    process.exitCode = 1;
  }
}

const labels = Object.fromEntries(
  faults
    .map((fault) => [caseName(fault), { cause: fault.cause, knownBug: fault.knownBug ?? null, split: fault.split, fault: fault.id }] as const)
    .sort(([a], [b]) => a.localeCompare(b)),
);
writeFileSync(labelsFile, JSON.stringify(labels, null, 2) + '\n');
