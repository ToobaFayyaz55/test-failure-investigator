# Results

Written by `npm run eval:report`. 36 test cases, none of which were used to write the rules or the prompt. How they were made: [docs/evaluation.md](../docs/evaluation.md).

## Was the cause right?

| Method | Cases | Right | Accuracy | 95% interval |
| --- | --- | --- | --- | --- |
| Always "product bug" | 36 | 15 | 42% | 27% to 58% |
| Simple rules | 36 | 22 | 61% | 45% to 75% |
| Agent, gemini-3.5-flash-lite | 36 | 29 | 81% | 65% to 90% |

## Per cause: found, and how often the claim was right

| Cause | Cases | Simple rules | Agent, gemini-3.5-flash-lite |
| --- | --- | --- | --- |
| Bug in the product | 15 | 15 of 15 found, 15 of 28 claims right | 14 of 15 found, 14 of 19 claims right |
| Problem in the test | 9 | 1 of 9 found, 1 of 1 claims right | 6 of 9 found, 6 of 7 claims right |
| Problem in the environment | 9 | 4 of 9 found, 4 of 4 claims right | 9 of 9 found, 9 of 10 claims right |
| Not enough evidence | 3 | 2 of 3 found, 2 of 3 claims right | 0 of 3 found, 0 of 0 claims right |

## Known bugs

| Method | Linked to the right known bug | Wrong links |
| --- | --- | --- |
| Simple rules | 5 of 7 | 11 |
| Agent, gemini-3.5-flash-lite | 7 of 7 | 1 |

## Effort per case (average)

| Run | Model calls | Tokens read | Tokens written | Time | Quotes verified |
| --- | --- | --- | --- | --- | --- |
| gemini-3.5-flash-lite | 5 | 18049 | 478 | 102 s | 36 of 36 |

## Mistakes

### Agent, gemini-3.5-flash-lite

| Case | Failed test | Right answer | Agent |
| --- | --- | --- | --- |
| case-05 | Product catalogue › search shows only matching products | Problem in the test | Bug in the product |
| case-18 | Cart › a product goes from its page into the cart | Not enough evidence | Bug in the product, BUG-32 |
| case-19 | Login › a customer can log in and out | Not enough evidence | Problem in the environment |
| case-24 | Contact form › a visitor can send a message | Problem in the test | Bug in the product |
| case-33 | Product catalogue › the next page shows other products | Bug in the product | Problem in the test |
| case-44 | Orders API › payment by gift-card is accepted | Not enough evidence | Bug in the product |
| case-49 | Favourites › a customer adds a favourite and removes it again | Problem in the test | Bug in the product |
