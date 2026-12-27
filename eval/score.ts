import { CAUSES, type Cause } from '../src/verdict.ts';
import type { Label } from './shared.ts';

export interface Answer { cause: Cause; knownBug: string | null }

export interface Score {
  cases: number;
  correct: number;
  /** The range in which the real accuracy plausibly lies, given how few cases there are. */
  interval: [number, number];
  perCause: Record<Cause, { cases: number; found: number; claimed: number }>;
  /** Of the failures caused by a known bug: how many were linked to the right one. */
  linked: number;
  linkable: number;
  /** A known bug was named where none, or another one, was right. This is the costly mistake: a new bug gets lost. */
  wrongLinks: number;
}

export function score(answers: Record<string, Answer>, labels: Record<string, Label>): Score {
  const names = Object.keys(answers);
  const correct = names.filter((n) => answers[n].cause === labels[n].cause).length;
  return {
    cases: names.length,
    correct,
    interval: wilson(correct, names.length),
    perCause: Object.fromEntries(CAUSES.map((cause) => [cause, {
      cases: names.filter((n) => labels[n].cause === cause).length,
      found: names.filter((n) => labels[n].cause === cause && answers[n].cause === cause).length,
      claimed: names.filter((n) => answers[n].cause === cause).length,
    }])) as Score['perCause'],
    linkable: names.filter((n) => labels[n].knownBug).length,
    linked: names.filter((n) => labels[n].knownBug && answers[n].knownBug === labels[n].knownBug).length,
    wrongLinks: names.filter((n) => answers[n].knownBug && answers[n].knownBug !== labels[n].knownBug).length,
  };
}

/** Wilson's 95% interval. Unlike the simple formula it stays sensible for few cases and for 0% or 100%. */
export function wilson(successes: number, total: number): [number, number] {
  if (!total) return [0, 1];
  const z = 1.96;
  const p = successes / total;
  const middle = p + (z * z) / (2 * total);
  const margin = z * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total));
  const scale = 1 + (z * z) / total;
  return [Math.max(0, (middle - margin) / scale), Math.min(1, (middle + margin) / scale)];
}
