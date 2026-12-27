import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Evidence } from '../src/evidence/types.ts';
import type { Cause, Verdict } from '../src/verdict.ts';

export interface Label { cause: Cause; knownBug: string | null; split: 'dev' | 'test'; fault: string }
export interface Result {
  verdict: Verdict;
  verified: boolean;
  steps: string[];
  modelCalls: number;
  inputTokens: number;
  outputTokens: number;
  seconds: number;
}

export const here = import.meta.dirname;
export const labels = JSON.parse(readFileSync(join(here, 'labels.json'), 'utf8')) as Record<string, Label>;
export const caseNames = (split: string) => Object.keys(labels).filter((name) => split === 'all' || labels[name].split === split);
export const readCase = (name: string) => JSON.parse(readFileSync(join(here, 'cases', `${name}.json`), 'utf8')) as Evidence;

export function readResults(run: string): Record<string, Result> {
  const dir = join(here, 'results', run);
  if (!existsSync(dir)) return {};
  return Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.json'))
    .map((file) => [file.replace('.json', ''), JSON.parse(readFileSync(join(dir, file), 'utf8')) as Result]));
}
