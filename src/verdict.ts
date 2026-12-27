export const CAUSES = ['product_bug', 'test_bug', 'environment', 'unclear'] as const;
export type Cause = (typeof CAUSES)[number];

export interface Verdict {
  cause: Cause;
  /** The id of a bug that is already reported, such as "BUG-15". */
  knownBug: string | null;
  confidence: 'low' | 'medium' | 'high';
  summary: string;
  /** Exact quotes from the evidence that support the summary. */
  quotes: string[];
  nextStep: string;
  /** A draft for a bug that is not known yet. A person decides whether to file it. */
  bugReport: { title: string; steps: string[]; expected: string; actual: string } | null;
}

export const CAUSE_NAMES: Record<Cause, string> = {
  product_bug: 'Bug in the product',
  test_bug: 'Problem in the test',
  environment: 'Problem in the environment',
  unclear: 'Not enough evidence',
};
