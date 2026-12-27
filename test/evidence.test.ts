import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { strToU8, zipSync } from 'fflate';
import { readReport } from '../src/evidence/playwright.ts';
import { redact } from '../src/evidence/redact.ts';

const dir = mkdtempSync(join(tmpdir(), 'evidence-'));
after(() => rmSync(dir, { recursive: true }));

const request = (url: string, status: number, extra = {}) => JSON.stringify({
  type: 'resource-snapshot',
  snapshot: { time: 12.4, request: { method: 'GET', url }, response: { status, content: { mimeType: 'application/json' } }, ...extra },
});

/** A small Playwright project with one failed, one flaky and one passed test. */
function project(): string {
  mkdirSync(join(dir, 'tests'), { recursive: true });
  mkdirSync(join(dir, 'src'), { recursive: true });
  writeFileSync(join(dir, 'package.json'), '{}');
  writeFileSync(join(dir, 'tests/login.spec.ts'), "import { open } from '../src/page';\ntest('fails', () => open());\n");
  writeFileSync(join(dir, 'src/page.ts'), "import { x } from 'some-package';\nexport const open = () => {};\n");
  writeFileSync(join(dir, 'context.md'), '# Error details\n\n```\nboom\n```\n\n# Page snapshot\n\n```yaml\n- heading "Login"\n```\n');
  writeFileSync(join(dir, 'trace.zip'), zipSync({
    '1-trace.network': strToU8([
      request('http://shop/main.js', 200),
      request('http://shop/broken.js', 404),
      request('http://api/users/login', 200, {
        _monotonicTime: 5,
        response: { status: 200, content: { mimeType: 'application/json', _file: 'resources/a.json' } },
      }),
      request('http://api/products', -1, { _monotonicTime: 9, response: { status: -1, content: {}, _failureText: 'net::ERR_FAILED' } }),
    ].join('\n')),
    '1-trace.trace': strToU8([
      JSON.stringify({ type: 'console', messageType: 'log', text: 'hello' }),
      JSON.stringify({ type: 'console', messageType: 'error', text: 'it broke' }),
    ].join('\n')),
    'resources/a.json': strToU8('{"access_token":"abc.def","name":"Test"}'),
  }));

  const result = (status: string, message?: string) => ({
    status, duration: 100, error: message ? { message } : undefined, errors: message ? [{ message }] : [],
    attachments: message ? [{ name: 'trace', path: join(dir, 'trace.zip') }, { name: 'error-context', path: join(dir, 'context.md') }] : [],
  });
  const spec = (title: string, status: string, results: unknown[]) => ({
    title, file: 'login.spec.ts', line: 2, id: title, tests: [{ projectName: 'chromium', timeout: 1000, status, results }],
  });
  const path = join(dir, 'results.json');
  writeFileSync(path, JSON.stringify({
    config: { rootDir: join(dir, 'tests') }, errors: [],
    suites: [{ title: 'login.spec.ts', specs: [], suites: [{ title: 'Login', specs: [
      spec('fails', 'unexpected', [result('failed', '\u001b[31mError: boom\u001b[39m\n\n> 2 | code\n')]),
      spec('flaky', 'flaky', [result('failed', 'Error: once'), result('passed')]),
      spec('passes', 'expected', [result('passed')]),
    ] }] }],
  }));
  return path;
}

test('a report becomes evidence for every failed and flaky test', () => {
  const [failed, flaky, ...rest] = readReport(project());
  assert.equal(rest.length, 0);
  assert.equal(failed.test.title, 'Login › fails');
  assert.equal(failed.error.message, 'Error: boom');
  assert.equal(failed.page, '- heading "Login"');
  assert.deepEqual(Object.keys(failed.sources), ['tests/login.spec.ts', 'src/page.ts']);
  assert.deepEqual([failed.run.total, failed.run.passed, failed.run.otherFailures.length], [3, 1, 1]);
  assert.deepEqual(flaky.test.attempts.map((a) => a.status), ['failed', 'passed']);
});

test('a trace keeps API calls and failed files, and leaves out loaded scripts', () => {
  const [{ network, console }] = readReport(project());
  assert.deepEqual(network!.map((r) => r.url), ['http://shop/broken.js', 'http://api/users/login', 'http://api/products']);
  assert.equal(network![2].failure, 'net::ERR_FAILED');
  assert.deepEqual(console, ['[error] it broke']);
});

test('secrets are removed, but the names of the fields stay', () => {
  const [{ network }] = readReport(project());
  assert.equal(network![1].responseBody, '{"access_token":"[removed]","name":"Test"}');
  assert.equal(redact('"password": "Qa!1"'), '"password": "[removed]"');
  assert.equal(redact('{"password":["is too short"]}'), '{"password":["is too short"]}');
  assert.equal(redact('Authorization: Bearer abc.def-123'), 'Authorization: Bearer [removed]');
  assert.equal(redact(`hash $2y$10$${'a'.repeat(53)}`), 'hash [removed password hash]');
  assert.equal(redact('real.person@mail.com and buyer@example.com'), '[removed email] and buyer@example.com');
});

test('a report that was copied from another computer finds its files next to it', () => {
  const report = readFileSync(project(), 'utf8').replaceAll(JSON.stringify(dir).slice(1, -1), 'C:\\\\ci\\\\shop\\\\test-results\\\\login');
  mkdirSync(join(dir, 'test-results/login'), { recursive: true });
  cpSync(join(dir, 'trace.zip'), join(dir, 'test-results/login/trace.zip'));
  const moved = join(dir, 'moved.json');
  writeFileSync(moved, report.replace(/"rootDir":"[^"]*"/, '"rootDir":"C:\\\\ci\\\\shop\\\\tests"'));
  const [failed] = readReport(moved);
  assert.equal(failed.network!.length, 3);
  assert.deepEqual(Object.keys(failed.sources), ['tests/login.spec.ts', 'src/page.ts']);
});

test('a file that is not a report is refused', () => {
  const path = join(dir, 'other.json');
  writeFileSync(path, '{"hello":1}');
  assert.throws(() => readReport(path), /not a Playwright JSON report/);
});
