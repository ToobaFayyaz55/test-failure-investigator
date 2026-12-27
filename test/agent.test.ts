import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, investigate } from '../src/agent/investigate.ts';
import type { Message, Model, Reply, ToolDefinition } from '../src/agent/model.ts';
import type { Evidence } from '../src/evidence/types.ts';
import { openKnowledge } from '../src/knowledge/open.ts';

const evidence: Evidence = {
  id: 'x',
  test: { title: 'Catalogue › sort by price', file: 'catalog.spec.ts', line: 1, project: 'chromium', timeoutMs: 1000, attempts: [{ status: 'failed', durationMs: 5, error: 'boom' }] },
  error: { message: 'Error: expected 1, received 9', snippet: null },
  network: [{ method: 'GET', url: 'http://api/products?sort=desc', status: 200, failure: null, durationMs: 5, requestBody: null, responseBody: '[9,1]' }],
  console: [], page: null,
  sources: { 'tests/catalog.spec.ts': "test('sort by price', () => {\n  check();\n});" },
  run: { total: 2, passed: 1, otherFailures: [] },
};
const knowledge = await openKnowledge();

type Call = [name: string, args: object];
/** Plays back prepared tool calls and remembers what it was sent. */
class ScriptedModel implements Model {
  readonly name = 'scripted';
  readonly offered: string[][] = [];
  received: Message[] = [];
  private readonly script: Call[][];
  constructor(...script: Call[][]) { this.script = script; }

  async chat(messages: Message[], tools: ToolDefinition[]): Promise<Reply> {
    this.received = messages;
    this.offered.push(tools.map((t) => t.function.name));
    const calls = this.script.length > 1 ? this.script.shift()! : this.script[0];
    return {
      message: { role: 'assistant', content: null, tool_calls: calls.map(([name, args], i) => ({ id: `c${i}`, type: 'function', function: { name, arguments: JSON.stringify(args) } })) },
      inputTokens: 10, outputTokens: 1,
    };
  }
}
const verdict = (changes = {}) => ({
  cause: 'product_bug', known_bug: 'BUG-15', confidence: 'high', summary: 'Sorting is reversed.',
  quotes: ['expected 1, received 9'], next_step: 'Fix it.',
  bug_report: { title: 'Sorting is reversed', steps: ['Sort by price'], expected: '1, 9', actual: '9, 1' }, ...changes,
});
const search: Call = ['search_known_bugs', { query: 'sorting by price is reversed' }];

test('the agent looks things up and then gives a checked verdict', async () => {
  const model = new ScriptedModel([['read_request', { number: 1 }]], [search], [['submit_verdict', verdict()]]);
  const result = await investigate(evidence, knowledge, model);
  assert.equal(result.verdict.knownBug, 'BUG-15');
  assert.equal(result.verified, true);
  assert.equal(result.modelCalls, 3);
  assert.deepEqual(result.steps, ['read_request: 1', 'search_known_bugs: sorting by price is reversed', 'submit_verdict']);
  const answers = model.received.filter((m) => m.role === 'tool').map((m) => m.content);
  assert.match(answers[0]!, /\[9,1\]/);
  assert.match(String(model.received[1].content), /#1 GET http:\/\/api\/products\?sort=desc -> 200/);
});

test('an invented quote is sent back and can be corrected', async () => {
  const model = new ScriptedModel([search], [['submit_verdict', verdict({ quotes: ['database exploded'] })]], [['submit_verdict', verdict()]]);
  const result = await investigate(evidence, knowledge, model);
  assert.equal(result.verified, true);
  assert.match(String(model.received.at(-2)?.content), /not in the evidence.*database exploded/);
});

test('a model that keeps inventing quotes is marked as not verified', async () => {
  const result = await investigate(evidence, knowledge, new ScriptedModel([['submit_verdict', verdict({ known_bug: 'none', quotes: ['nonsense'] })]]));
  assert.equal(result.verified, false);
  assert.equal(result.modelCalls, 3);
});

test('a model that never decides is stopped: in the end only the verdict is offered', async () => {
  const model = new ScriptedModel([['read_page', {}]]);
  const result = await investigate(evidence, knowledge, model);
  assert.equal(result.modelCalls, 10);
  assert.equal(model.offered[0].length, 6);
  assert.deepEqual(model.offered.at(-1), ['submit_verdict']);
  assert.equal(result.verdict.cause, 'unclear');
});

test('broken tool calls get an explanation instead of ending the run', async () => {
  const model = new ScriptedModel([['delete_everything', {}], ['read_source', { file: 'secret.ts' }], ['read_request', { number: 99 }]], [['submit_verdict', verdict({ known_bug: 'none' })]]);
  await investigate(evidence, knowledge, model);
  const answers = model.received.filter((m) => m.role === 'tool').map((m) => m.content);
  assert.match(answers[0]!, /no tool called "delete_everything"/);
  assert.match(answers[1]!, /There is no file "secret.ts"/);
  assert.match(answers[2]!, /no request #99/);
});

test('the check of a verdict', () => {
  const shown = 'Error: it said "hello"\n  24 |   await   click();';
  const problems = (changes: object, seen: string[] = []) =>
    check(verdict({ known_bug: 'none', quotes: ['it said'], ...changes }), shown, new Set(seen)).problems;
  assert.deepEqual(problems({}), []);
  assert.deepEqual(problems({ quotes: ['It said “hello”', 'await click();'] }), []);
  assert.equal(problems({ quotes: [] }).length, 1);
  assert.deepEqual(problems({ quotes: [], cause: 'unclear' }), []);
  assert.match(problems({ bug_report: undefined })[0], /needs a bug_report/);
  assert.match(problems({ must_change: 'test_project' })[0], /contradicts/);
  assert.deepEqual(problems({ must_change: 'shop' }), []);
  assert.match(problems({ known_bug: 'BUG-15' })[0], /did not come up/);
  assert.deepEqual(problems({ known_bug: 'BUG-15' }, ['BUG-15']), []);
  assert.match(problems({ known_bug: 'BUG-15', cause: 'test_bug' }, ['BUG-15'])[0], /only fits/);
  assert.match(check(verdict({ known_bug: 'none', quotes: ['it said'] }), shown, new Set(), false).problems[0], /search_known_bugs once/);
  assert.equal(check({ cause: 'aliens' }, shown, new Set()).verdict, null);
});
