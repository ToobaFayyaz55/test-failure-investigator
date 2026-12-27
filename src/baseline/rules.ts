import type { Evidence } from '../evidence/types.ts';
import type { KnowledgeStore } from '../knowledge/store.ts';
import type { Cause, Verdict } from '../verdict.ts';

/**
 * The simple alternative to the agent: patterns in the error, without AI. It shows what the agent adds,
 * and it is what the command uses when there is no API key.
 */
const patterns: { cause: Cause; reason: string; pattern: RegExp }[] = [
  { cause: 'environment', reason: 'The shop or a service behind it could not be reached.',
    pattern: /ECONNREFUSED|ECONNRESET|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|ERR_CONNECTION|ERR_NAME_NOT_RESOLVED|SQLSTATE\[HY000\]|answered (?:502|503|504)/ },
  { cause: 'environment', reason: 'The browser could not be started.', pattern: /Executable doesn't exist|browserType\.launch/ },
  { cause: 'environment', reason: 'The shop has no test data.', pattern: /enough matching products/ },
  { cause: 'test_bug', reason: 'The locator fits more than one element.', pattern: /strict mode violation/ },
  { cause: 'test_bug', reason: 'The test waited for an element that never came, so its locator is probably outdated.',
    pattern: /Test timeout of \d+ms exceeded[\s\S]*waiting for (?:getBy|locator)/ },
  { cause: 'product_bug', reason: 'The shop crashed on a request.', pattern: /answered 500/ },
  { cause: 'product_bug', reason: 'The shop gave another result than the test expects.', pattern: /Expected[\s\S]*Received|expect\(/ },
];

export function applyRules(evidence: Evidence, knowledge: KnowledgeStore): Verdict {
  const { message } = evidence.error;
  const match = patterns.find(({ pattern }) => pattern.test(message));
  const noEvidence = !evidence.network && /timeout|toBeVisible/i.test(message);
  const cause = noEvidence ? 'unclear' : (match?.cause ?? 'unclear');
  const knownBug = cause === 'product_bug' ? similarBug(evidence.test.title, knowledge) : null;

  return {
    cause,
    knownBug,
    confidence: 'low',
    summary: noEvidence ? 'The test timed out and no trace was kept.' : (match?.reason ?? 'No rule fits this error.'),
    quotes: [message.split('\n')[0]],
    nextStep: 'Check this by hand: the rules only look at the error message.',
    bugReport: null,
  };
}

/** Words that are in most titles and so say nothing about a match. */
const EVERYWHERE = new Set(['customer', 'product', 'cannot']);

/** The best word match counts if at least two telling words of the bug's title are in the test's title. */
function similarBug(testTitle: string, knowledge: KnowledgeStore): string | null {
  const [id] = knowledge.byWords(testTitle, 'bug');
  const bug = knowledge.entries.find((entry) => entry.id === id);
  if (!bug) return null;
  const words = stems(testTitle);
  return [...stems(bug.title)].filter((word) => words.has(word) && !EVERYWHERE.has(word)).length >= 2 ? bug.id : null;
}

const stems = (text: string) => new Set((text.toLowerCase().match(/[a-z]{4,}/g) ?? []).map((word) => word.replace(/(?:ing|ed|es|s|e)$/, '')));
