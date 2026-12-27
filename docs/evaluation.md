# How the evaluation works

The question: when a test fails, how often does the investigator name the right cause? And is it better than simple rules that need no AI?

## The cases

There are 49 failures. Each one was made on purpose, so its cause is certain:

1. A private copy of the shop runs in Docker, with all 70 tests of [toolshop-playwright-tests](https://github.com/ToobaFayyaz55/toolshop-playwright-tests) passing.
2. One fault is added: to the shop, to a test, or to the environment.
3. Playwright runs. One of the failures it reports is saved as a case.
4. The fault is taken out again.

| Cause | Cases | Examples of faults |
|---|---|---|
| Bug in the product | 20 | Expired cards accepted, sorting reversed, password hash in an answer |
| Problem in the test | 13 | Outdated locator, wrong expected text, fixed e-mail address, a check that does not wait |
| Problem in the environment | 11 | API stopped, wrong host, empty database, too many requests, no browser installed |
| Not enough evidence | 5 | The same kinds of failures, but nobody can tell the cause |

Ten of the 20 product bugs copy a bug from the known bug list. The others are new, and the right answer is that no known bug fits.

All faults are listed in [lab/faults.ts](../lab/faults.ts). The code that makes the cases is [lab/make-cases.ts](../lab/make-cases.ts).

## Unclear on purpose

In four of the five unclear cases the trace and the page snapshot were thrown away after the run, as if nobody had kept them. In the fifth the database was down, but the shop only answered "Something went wrong", which looks the same as a crash in its code. A tool that always names a cause would be wrong here, and it would send someone in the wrong direction.

## Two groups

- **13 dev cases** were used to write the rules, the instructions and the limits of the agent.
- **36 test cases** only give the score.

Case names are shuffled numbers, so that they do not reveal the cause. The labels are in a separate file that the agent never receives.

## What is measured

- **Accuracy:** the share of right causes, with a 95% interval. For 36 cases it is wide, about 15 points in each direction. Small differences between two methods mean nothing.
- **Per cause:** how many were found, and how many claims were right. "Always product bug" finds every product bug, but most of its claims are wrong.
- **Known bugs:** linked to the right one, and wrong links. A wrong link is the worse mistake: a new bug would be closed as already reported.

## What the score does not show

- The faults were invented for this project. Real failures are messier, and often have more than one cause.
- Rules, instructions and faults were written for the same shop by the same project. On another application the scores would be different.
- Whether an explanation is good is not measured. Only the cause and the link to a known bug are.
- A model can answer differently the next time. Each case was run once.
- The average time is not typical. One case took 35 minutes, for an unknown reason. Without it the average is 44 seconds.
- Two faults only show when the shop is slow, so the shop was slowed down for them. The fault is still in the test: it does not wait.

## Run it yourself

```bash
npm run eval -- --split dev     # practice cases
npm run eval                    # the 36 test cases
npm run eval:report             # writes eval/RESULTS.md, needs no key
```

A run saves every finished case, so it can go on after an interruption or on the next day. On the free plan of Gemini the test cases need roughly 200 requests.

To make the cases again, with Docker running:

```bash
cd ../toolshop-playwright-tests && npm ci && npm run shop:start && npm run shop:reset
cd ../test-failure-investigator
node --experimental-strip-types lab/make-cases.ts --tests ../toolshop-playwright-tests
```
