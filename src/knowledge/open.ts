import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { ModelClient } from '../agent/model.ts';
import { KnowledgeStore, readEntries, type Embed } from './store.ts';

const folder = resolve(import.meta.dirname, '../../knowledge');

/** Opens the known bugs and shop rules. With a model, search by meaning is added if it has embeddings. */
export async function openKnowledge(model?: { client: ModelClient; embeddingModel: string }, cacheFile = '.cache/embeddings.json'): Promise<KnowledgeStore> {
  const entries = [
    ...readEntries(resolve(folder, 'known-bugs.md'), 'bug'),
    ...readEntries(resolve(folder, 'shop-rules.md'), 'rule'),
  ];
  if (!model?.embeddingModel) return KnowledgeStore.open(entries);
  return KnowledgeStore.open(entries, cached((texts, purpose) => model.client.embed(texts, purpose), model.embeddingModel, cacheFile));
}

/** The same text always gives the same vector, so each text is sent only once. */
function cached(embed: Embed, model: string, file: string): Embed {
  const known: Record<string, number[]> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  return async (texts, purpose) => {
    const keys = texts.map((text) => createHash('sha256').update(`${model}\n${purpose}\n${text}`).digest('hex').slice(0, 24));
    const missing = texts.filter((_, i) => !known[keys[i]]);
    if (missing.length) {
      const vectors = await embed(missing, purpose);
      missing.forEach((text, i) => { known[keys[texts.indexOf(text)]] = [...vectors[i]].map((n) => Number(n.toFixed(5))); });
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, JSON.stringify(known));
    }
    return keys.map((key) => Float32Array.from(known[key]));
  };
}
