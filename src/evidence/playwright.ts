import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { redact } from './redact.ts';
import { readTrace } from './trace.ts';
import type { Evidence } from './types.ts';

/** The parts of Playwright's JSON report that are used here. */
interface JsonError { message?: string; snippet?: string }
interface JsonResult {
  status: string;
  duration: number;
  error?: JsonError;
  errors: JsonError[];
  attachments: { name: string; path?: string }[];
}
interface JsonTest { projectName: string; timeout: number; status: string; results: JsonResult[] }
interface JsonSpec { title: string; file: string; line: number; id: string; tests: JsonTest[] }
interface JsonSuite { title: string; specs: JsonSpec[]; suites?: JsonSuite[] }
export interface JsonReport { config: { rootDir: string }; suites: JsonSuite[]; errors: JsonError[] }

/** Turns a Playwright JSON report into one piece of evidence per failed or flaky test. */
export function readReport(path: string): Evidence[] {
  const report = JSON.parse(readFileSync(path, 'utf8')) as JsonReport;
  if (!Array.isArray(report.suites)) throw new Error(`${path} is not a Playwright JSON report`);

  const tests = report.suites.flatMap((suite) => flatten(suite, []));
  const failed = tests.filter(({ test }) => test.status === 'unexpected' || test.status === 'flaky');
  // A report from another computer, such as a CI artifact, contains paths that do not exist here.
  // In that case the files are expected next to the report.
  const here = dirname(resolve(path));
  const moved = !existsSync(report.config.rootDir);
  const rootDir = moved ? join(here, report.config.rootDir.split(/[\\/]/).at(-1)!) : report.config.rootDir;
  const root = moved ? here : projectRoot(rootDir);

  return failed.map(({ title, spec, test }) => {
    const result = test.results.findLast((r) => r.status !== 'passed')!;
    const attachment = (name: string) => {
      const original = result.attachments.find((a) => a.name === name)?.path;
      if (!original) return null;
      const besideReport = join(here, 'test-results', ...original.split(/[\\/]/).slice(-2));
      return [original, besideReport].find((file) => existsSync(file)) ?? null;
    };
    const tracePath = attachment('trace');
    const trace = tracePath ? readTrace(tracePath) : null;
    const contextPath = attachment('error-context');

    return {
      id: `${spec.id}-${test.projectName}`,
      test: {
        title,
        file: spec.file,
        line: spec.line,
        project: test.projectName,
        timeoutMs: test.timeout,
        attempts: test.results.map((r) => ({
          status: r.status,
          durationMs: r.duration,
          error: r.error ? firstLine(clean(r.error.message)) : null,
        })),
      },
      error: {
        message: result.errors.map((e) => withoutSnippet(clean(e.message))).join('\n\n') || 'No error message was reported.',
        snippet: result.error?.snippet ? clean(result.error.snippet) : null,
      },
      network: trace?.network ?? null,
      console: trace?.console ?? null,
      page: contextPath ? pageSnapshot(readFileSync(contextPath, 'utf8')) : null,
      sources: readSources(resolve(rootDir, spec.file), root),
      run: {
        total: tests.length,
        passed: tests.filter((t) => t.test.status === 'expected').length,
        otherFailures: failed
          .filter((other) => other.test !== test)
          .map((other) => ({
            title: other.title,
            project: other.test.projectName,
            error: firstLine(clean(other.test.results.find((r) => r.error)?.error?.message)),
          })),
      },
    };
  });
}

function flatten(suite: JsonSuite, parents: string[]): { title: string; spec: JsonSpec; test: JsonTest }[] {
  // The outermost suite is named after the file, which is reported separately.
  const path = suite.title.endsWith('.ts') || suite.title.endsWith('.js') ? parents : [...parents, suite.title];
  return [
    ...suite.specs.flatMap((spec) => spec.tests.map((test) => ({ title: [...path, spec.title].join(' › '), spec, test }))),
    ...(suite.suites ?? []).flatMap((child) => flatten(child, path)),
  ];
}

const clean = (text = '') => redact(stripVTControlCharacters(text)).trim();
const firstLine = (text: string) => {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  return lines.slice(0, 5).join(' | ').slice(0, 300);
};
/** Playwright repeats the code snippet and the stack inside the message; the snippet is kept on its own. */
const withoutSnippet = (text: string) => text.split(/\n\s*(?:\d+ \||> ?\d+ \|)/)[0].trim();

/** Playwright writes the accessibility tree of the page, or of the element it checked, as a YAML block. */
function pageSnapshot(markdown: string): string | null {
  const yaml = markdown.match(/```yaml\n([\s\S]*?)```/)?.[1];
  return yaml ? redact(yaml.trim()) : null;
}

function projectRoot(dir: string): string {
  for (let current = dir; ; current = dirname(current)) {
    if (existsSync(join(current, 'package.json'))) return current;
    if (dirname(current) === current) return dir;
  }
}

/** The spec file plus everything it imports from the same project, directly or indirectly. */
function readSources(spec: string, root: string): Record<string, string> {
  const sources: Record<string, string> = {};
  const visit = (file: string) => {
    const name = relative(root, file).replaceAll('\\', '/');
    if (name.startsWith('..') || name in sources || !existsSync(file)) return;
    sources[name] = readFileSync(file, 'utf8');
    for (const [, target] of sources[name].matchAll(/(?:from|import)\s+['"](\.[^'"]+)['"]/g)) {
      const path = resolve(dirname(file), target);
      visit([path, `${path}.ts`, `${path}.js`, join(path, 'index.ts')].find((p) => /\.[jt]s$/.test(p) && existsSync(p)) ?? path + '.ts');
    }
  };
  visit(spec);
  return sources;
}
