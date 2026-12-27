import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openKnowledge } from '../src/knowledge/open.ts';
import { KnowledgeStore, type Entry } from '../src/knowledge/store.ts';

test('every bug report and shop rule can be found', async () => {
  const { entries } = await openKnowledge();
  assert.equal(entries.filter((e) => e.kind === 'bug').length, 36);
  assert.ok(entries.filter((e) => e.kind === 'rule').length >= 9);
  assert.equal(new Set(entries.map((e) => e.id)).size, entries.length);
});

test('word search finds other forms of a word and keeps bugs and rules apart', async () => {
  const store = await openKnowledge();
  assert.equal((await store.search('sorted by price reversed', 'bug'))[0].id, 'BUG-15');
  assert.ok((await store.search('minimum age', 'rule')).every((e) => e.kind === 'rule'));
  assert.deepEqual(await store.search('?!', 'bug'), []);
  assert.doesNotReject(store.search('"quoted" AND (NEAR* text', 'bug'));
});

test('search by meaning finds an entry that shares no word with the query', async () => {
  const entries: Entry[] = [
    { id: 'A', kind: 'bug', title: 'Customers get locked out', text: '' },
    { id: 'B', kind: 'bug', title: 'Pictures are missing', text: '' },
  ];
  // A tiny stand-in for an embedding model: the first number means "signing in", the second "images".
  const embed = async (texts: string[]) => texts.map((t) => Float32Array.from(/lock|login/.test(t) ? [1, 0.1] : [0.1, 1]));
  assert.deepEqual(await (await KnowledgeStore.open(entries)).search('login impossible', 'bug'), []);
  assert.equal((await (await KnowledgeStore.open(entries, embed)).search('login impossible', 'bug'))[0].id, 'A');
});
