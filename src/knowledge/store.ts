import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

export interface Entry { id: string; kind: 'bug' | 'rule'; title: string; text: string }
export type Embed = (texts: string[], purpose: 'document' | 'query') => Promise<Float32Array[]>;

/** Each "##" section of a Markdown file is one entry, for example "## BUG-15: Sorting is reversed". */
export function readEntries(path: string, kind: Entry['kind']): Entry[] {
  const sections = readFileSync(path, 'utf8').replaceAll('\r\n', '\n').split(/^## /m).slice(1);
  return sections.map((section) => {
    const [heading, ...rest] = section.split('\n');
    const [, id, title] = heading.match(/^([A-Z]+-\d+):\s*(.+)$/) ?? [null, heading.trim(), heading.trim()];
    return { id, kind, title, text: rest.join('\n').trim() };
  });
}

/**
 * Search over known bugs and shop rules. SQLite does the word search. If an embedding model is available,
 * a search by meaning runs next to it and both rankings are combined.
 */
export class KnowledgeStore {
  private readonly db = new DatabaseSync(':memory:');
  private readonly vectors = new Map<string, Float32Array>();
  private readonly embed: Embed | null;
  readonly entries: Entry[];

  private constructor(entries: Entry[], embed: Embed | null) {
    this.entries = entries;
    this.embed = embed;
    // The porter tokenizer also finds other forms of a word: "sorting" matches "sort".
    this.db.exec("CREATE VIRTUAL TABLE entries USING fts5(id UNINDEXED, kind UNINDEXED, title, text, tokenize = 'porter unicode61')");
    const insert = this.db.prepare('INSERT INTO entries VALUES (?, ?, ?, ?)');
    for (const { id, kind, title, text } of entries) insert.run(id, kind, title, text);
  }

  static async open(entries: Entry[], embed: Embed | null = null): Promise<KnowledgeStore> {
    const store = new KnowledgeStore(entries, embed);
    if (embed) {
      const vectors = await embed(entries.map((e) => `${e.title}\n${e.text}`), 'document');
      entries.forEach((entry, i) => store.vectors.set(entry.id, vectors[i]));
    }
    return store;
  }

  /** Facts about the test environment. They apply to every failure. */
  get general(): Entry | undefined {
    return this.entries.find((entry) => entry.id === 'Test environment');
  }

  async search(query: string, kind: Entry['kind'], limit = 4): Promise<Entry[]> {
    const rankings = [this.byWords(query, kind)];
    if (this.embed) rankings.push(await this.byMeaning(query, kind));

    // Reciprocal rank fusion: an entry scores by its place in each ranking. Word scores and cosine
    // distances are on different scales, so adding the scores themselves would make no sense.
    const scores = new Map<string, number>();
    for (const ranking of rankings) {
      ranking.forEach((id, place) => scores.set(id, (scores.get(id) ?? 0) + 1 / (60 + place)));
    }
    return [...scores.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => this.entries.find((e) => e.id === id)!);
  }

  byWords(query: string, kind: Entry['kind']): string[] {
    const words = [...new Set(query.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])].filter((w) => !COMMON.has(w));
    if (!words.length) return [];
    // A word in the title counts five times as much as one in the text.
    return this.db
      .prepare('SELECT id FROM entries WHERE entries MATCH ? AND kind = ? ORDER BY bm25(entries, 0, 0, 5, 1) LIMIT 10')
      .all(words.map((w) => `"${w}"`).join(' OR '), kind)
      .map((row) => row.id as string);
  }

  private async byMeaning(query: string, kind: Entry['kind']): Promise<string[]> {
    const [vector] = await this.embed!([query], 'query');
    return this.entries
      .filter((e) => e.kind === kind)
      .map((e) => ({ id: e.id, similarity: cosine(vector, this.vectors.get(e.id)!) }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 10)
      .map((e) => e.id);
  }
}

const COMMON = new Set(['the', 'and', 'for', 'not', 'with', 'that', 'this', 'are', 'was', 'but', 'from', 'has', 'have', 'does', 'after', 'when', 'test', 'expected', 'received', 'error', 'shows', 'instead']);

export function cosine(a: Float32Array, b: Float32Array): number {
  let dot = 0, lengthA = 0, lengthB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    lengthA += a[i] * a[i];
    lengthB += b[i] * b[i];
  }
  return dot / (Math.sqrt(lengthA * lengthB) || 1);
}
