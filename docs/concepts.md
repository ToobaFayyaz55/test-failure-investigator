# The AI ideas behind this project

Short explanations, each with the place in the code where the idea is used.

## 1. A language model only continues text

The model gets text and predicts what comes next. It has no memory between two requests, so the whole conversation is sent again every time. That is why `messages` in `src/agent/investigate.ts` keeps growing, and why long evidence costs tokens again and again.

A **token** is a piece of a word, roughly four English characters. Limits and prices are counted in tokens.

## 2. Tool calling

The model cannot open a file. It can only *ask* for it, by answering with a function name and arguments:

```json
{ "name": "read_request", "arguments": "{\"number\": 4}" }
```

The program runs the function and sends the result back as a new message. The model never runs anything itself. See `toolDefinitions` and `Toolbox` in `src/agent/tools.ts`.

## 3. An agent is a loop

```
send the conversation -> the model asks for a tool -> run it -> add the result -> repeat
```

The loop ends when the model calls `submit_verdict`. What makes this an agent instead of a single question: the model decides which evidence to look at next, depending on what it has just seen. A failure with a refused connection needs one look. A wrong price needs the rules, the request and the bug list.

A loop needs a limit, or a confused model runs forever. Here the model gets seven looks. After that `submit_verdict` is the only tool it is offered.

## 4. Structured output

A report needs fixed fields, not free text. `submit_verdict` is a tool whose parameters are the fields: the cause has to be one of four values. The model fills in the form, and the program still checks the values, because a schema makes mistakes rare but not impossible.

## 5. Embeddings

An embedding model turns a text into a list of numbers. Texts with a similar meaning get similar numbers. **Cosine similarity** measures how similar: 1 means the same direction, 0 means unrelated. See `cosine` in `src/knowledge/store.ts`.

## 6. Hybrid search

- Word search (**BM25**) counts matching words. Rare words weigh more, long texts weigh less.
- Search by meaning compares embeddings.

**Reciprocal rank fusion** combines the two lists: an entry gets `1 / (60 + place)` from each list, and the sums decide. An entry that both searches like ends up on top.

Looking something up and giving it to the model is called **retrieval-augmented generation (RAG)**. Here the search is a tool, so the agent decides when to search and with which words.

## 7. Hallucination and grounding

A model can state something false in a convincing way. Two things help here:

- **Quotes are checked.** The program looks for every quote in the evidence. An invented one is rejected.
- **"Not enough evidence" is an allowed answer.** Without it, a model has to guess.

A correct quote does not prove a correct conclusion. That is what the evaluation is for.

## 8. Prompt injection

Text that the model reads can contain instructions, for example in a product review. The instructions tell the model to treat evidence as data, but a prompt is not a security barrier. The real protection is that the tools can only read.

## 9. Evaluation

"It looks good" is not a result. Three things make a score meaningful:

1. **Known answers.** Each failure was caused on purpose, so the right cause is certain.
2. **Separate test cases.** The prompt and the rules were improved only with the dev cases. Scores come from cases that were not used for that. Otherwise the score would show how well the prompt was fitted to them.
3. **A baseline.** If simple rules did just as well, the AI would not be worth its cost.

With few cases, luck plays a part. The 95% interval in the results shows how large that part can be.
