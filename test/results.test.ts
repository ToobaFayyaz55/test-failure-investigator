import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyRules } from '../src/baseline/rules.ts';
import { openKnowledge } from '../src/knowledge/open.ts';
import { renderReport } from '../src/report.ts';
import { score, wilson } from '../eval/score.ts';
import { caseNames, labels, readCase, type Label } from '../eval/shared.ts';

const label = (cause: Label['cause'], knownBug: string | null = null): Label => ({ cause, knownBug, split: 'test', fault: '' });

test('the score counts causes, links to known bugs and wrong links', () => {
  const s = score(
    { a: { cause: 'product_bug', knownBug: 'BUG-1' }, b: { cause: 'product_bug', knownBug: 'BUG-2' }, c: { cause: 'test_bug', knownBug: null } },
    { a: label('product_bug', 'BUG-1'), b: label('product_bug'), c: label('environment') },
  );
  assert.deepEqual([s.cases, s.correct, s.linked, s.linkable, s.wrongLinks], [3, 2, 1, 1, 1]);
  assert.deepEqual(s.perCause.test_bug, { cases: 0, found: 0, claimed: 1 });
});

test("Wilson's interval matches published values", () => {
  const [low, high] = wilson(8, 10);
  assert.ok(Math.abs(low - 0.49) < 0.005 && Math.abs(high - 0.943) < 0.005);
  assert.equal(wilson(0, 0)[1], 1);
});

test('every label has a case, and no case gives its answer away', () => {
  for (const name of caseNames('all')) {
    const evidence = readCase(name);
    assert.equal(evidence.id, name);
    assert.ok(!('label' in evidence) && !('cause' in evidence));
  }
  assert.equal(caseNames('dev').length + caseNames('test').length, Object.keys(labels).length);
});

test('no case contains a token or a password hash', () => {
  for (const name of caseNames('all')) {
    assert.doesNotMatch(JSON.stringify(readCase(name)), /eyJ[\w-]{10,}\.|\$2y\$|"(?:password|access_token)\\?":\s*\\?"(?!\[removed\])/, name);
  }
});

test('the report shows the verdict, and a quote cannot break its layout', async () => {
  const evidence = readCase(caseNames('dev')[0]);
  const verdict = applyRules(evidence, await openKnowledge());
  const text = renderReport([{ evidence, verdict: { ...verdict, quotes: ['```\n# not a heading'] }, verified: false, steps: ['read_page'] }], 'test');
  assert.match(text, /\| 1 \| /);
  assert.match(text, /could not all be found/);
  assert.match(text, /````text\n```\n# not a heading\n````/);
});
