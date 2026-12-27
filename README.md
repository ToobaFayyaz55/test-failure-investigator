# Test failure investigator

[![Tests](https://github.com/ToobaFayyaz55/test-failure-investigator/actions/workflows/tests.yml/badge.svg)](https://github.com/ToobaFayyaz55/test-failure-investigator/actions/workflows/tests.yml)

A failed test does not say who is at fault: the product, the test, or the environment. This command line tool finds out. An AI agent reads the results of a [Playwright](https://playwright.dev) run, looks at the requests, the page and the test's code, checks the list of known bugs, and writes a short report with evidence.

It works on the failures of [toolshop-playwright-tests](https://github.com/ToobaFayyaz55/toolshop-playwright-tests), and its known bugs come from [toolshop-manual-testing](https://github.com/ToobaFayyaz55/toolshop-manual-testing).

## What it does

- **Names one of four causes:** bug in the product, problem in the test, problem in the environment, or not enough evidence.
- **Recognises known bugs,** so the same bug is not reported twice. For a new one it drafts a bug report.
- **Proves its claims.** Every quote is compared with the real evidence. An invented quote is sent back to the model.
- **Only reads.** The agent cannot run code, change files or send anything. A person decides what happens next.
- **Removes secrets** such as passwords and tokens before anything is saved or sent.

## Does it work?

That is measured, not assumed. A private copy of the shop, its tests and its environment were broken in 49 known ways, and the tool has to name each cause. The same cases go to a set of simple rules without AI, to see whether the AI is worth it.

On the 36 test cases, which were not used to write the prompt or the rules:

| | Right cause | Linked to the right known bug | Wrong links |
|---|---|---|---|
| Simple rules | 22 of 36 (61%) | 5 of 7 | 11 |
| Agent with Gemini 3.5 Flash-Lite | 29 of 36 (81%) | 7 of 7 | 1 |

The agent's weak spot: it never said "not enough evidence". In all three cases where nobody could know the cause, it named one anyway. With 36 cases the numbers are rough: the 95% interval of the agent goes from 65% to 90%, so part of its lead over the rules could be luck.

All scores and every mistake are in [eval/RESULTS.md](eval/RESULTS.md). [docs/evaluation.md](docs/evaluation.md) explains how the cases were made and what the scores do not show.

## Run it

You need [Node.js](https://nodejs.org) 22.16 or newer.

```bash
npm ci
npm run investigate -- example/results.json --rules-only
```

This uses the simple rules and needs no key. For the agent:

1. Create a free key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to `.env` and put the key behind `LLM_API_KEY=`.
3. Run `npm run investigate -- example/results.json`.

The report is written to `investigation/report.md`.

The example has three failures: a wrong discount in the shop (new bug), reversed sorting (known bug BUG-15) and an outdated locator in a test. In a recorded run the agent got only the second one right, so read its reports as a first opinion.

Google uses the data of its free plan to improve its products. Send only test data there. The tool also works with a model on your own computer: see `.env.example`.

### With your own Playwright project

```bash
PLAYWRIGHT_JSON_OUTPUT_FILE=results.json npx playwright test --reporter=json
```

Keep traces with `trace: 'retain-on-failure'` in `playwright.config.ts`. Without a trace the agent sees only the error message. Then replace [knowledge/known-bugs.md](knowledge/known-bugs.md) and [knowledge/shop-rules.md](knowledge/shop-rules.md) with the bugs and rules of your application.

## How it is built

TypeScript on Node.js, SQLite for word search, embeddings for search by meaning, and any model with an OpenAI-compatible API. The agent loop is written without a framework. The only runtime dependency reads zip files.

```
src/evidence/    reads Playwright reports and traces
src/knowledge/   search over known bugs and shop rules
src/agent/       the agent: loop, tools, instructions, check of the verdict
src/baseline/    simple rules for comparison
eval/            labelled failures, runner, scores
lab/             makes the labelled failures
```

- [Architecture](docs/architecture.md): the parts, and why they are built this way
- [The AI ideas behind it](docs/concepts.md): tool calling, agents, embeddings, evaluation
- [Evaluation](docs/evaluation.md)

## Tests

```bash
npm test
npm run typecheck
```

The tests need no key and no network: a stand-in plays the part of the model. GitHub Actions also computes the scores again from the saved verdicts.
