# askdocs

[![test](https://github.com/aman-singh01/askdocs/actions/workflows/test.yml/badge.svg)](https://github.com/aman-singh01/askdocs/actions/workflows/test.yml)

Ask a question about the [lm-evaluation-harness](https://github.com/EleutherAI/lm-evaluation-harness) docs and get the
sections that answer it, with links. It runs as a Cloudflare Worker built with Hono.

**Live:** https://askdocs.singhaman232001.workers.dev

A React page streams a short answer and shows its work: a map of all 155 passages lights up the five that search
picked, marks the ones the answer cited, and lists each with its similarity score. The same answers are available from
`/api/ask?q=` (JSON) and `/api/ask/stream?q=` (server-sent events: `found`, `token`, then `done` with the checked answer
and its sources, or `failed`). `/api/search?q=` returns the passages alone and `/api/passage?id=` one passage in full.

Each passage can be read in full on the page. A follow-up (`&prev=` the question it follows) is searched and answered
together with that question. **Follow-ups have tests of the plumbing but no measure of answer quality yet.**

## Run it

```
npm install
npm run dev      # http://localhost:8787 ; needs a Cloudflare sign-in and the index below
npm test
npm run eval
```

## When something fails

| What happens | What askdocs does |
|---|---|
| A model or index call fails or hangs | Waits a set time, then tries once more |
| Embedding search is still down | Answers from keyword matches and says so; `mode` is `keyword` |
| No answer can be written | Lists the closest sections anyway (`/api/ask` returns them with status 503) |
| The daily free AI allowance is used up | Says so and when it returns (00:00 UTC), without retrying |
| The answer stream goes quiet | Ends it with a message; unchecked text is removed from the page |
| The same question is asked again | Serves the saved answer for up to an hour, using no allowance |

Saved answers are held in memory by each Worker instance, so they are lost when it stops. The free allowance did run
out on 23 December 2026, during a day of evaluation runs.

## How search was chosen

40 questions written in a user's words, over 155 passages (13 files), measured against the live Worker on 22 December 2026.

| Search (`?mode=`) | Right section first | Right section in top 5 |
|---|---|---|
| `keyword` (BM25) | 20/40 (50%) | 29/40 (73%) |
| `vector` (bge-base-en-v1.5 and Vectorize), default | 26/40 (65%) | 38/40 (95%) |
| `hybrid` (reciprocal rank fusion of the two) | 24/40 (60%) | 35/40 (88%) |

Combining the two did worse than embeddings alone here. Each passage is embedded with the headings above it. Without
them, `vector` put the right section first 29 times and in the top five 37 times. The answer step reads all five, so
the top-five figure matters more to it.

Limits: the questions were written by reading the docs, so they are not real user questions. The default was picked
on these same questions, and 40 is too few to separate `vector` from `hybrid` with confidence.

### Reranking was tried and not used

`@cf/baai/bge-reranker-base` reordered the 20 nearest passages. Measured on 23 December 2026:

| Question file | Search | Right section first | Right section in top 5 |
|---|---|---|---|
| `questions.json` | `vector` | 26/40 | 38/40 |
| `questions.json` | with reranking | 17/40 | 34/40 |
| `heldout.json` | `vector` | 9/16 | 14/16 |
| `heldout.json` | with reranking | 10/16 | 14/16 |

It was clearly worse on the first set and about the same on the second, so it is not in the code. I did not test why.

## Answers

`/api/ask` takes the 5 nearest passages and has Llama 3.3 70B answer from them only. An answer that cites no real
passage is replaced by "the passages do not answer this". One visitor gets about 10 questions a minute.

Measured on 23 December 2026 with `npm run eval:answers -- https://your-worker.workers.dev [question file]`.

| Measure | Llama 3.1 8B, plain headings | Llama 3.3 70B, heading paths |
|---|---|---|
| `questions.json`: got an answer | 38/40 | 39/40 |
| `questions.json`: cited the expected section | 34/40 | 37/40 |
| `unanswerable.json`: refused | 10/10 | 10/10 |
| `heldout.json`: cited the expected section | 14/16 | 14/16 |

Run again the same day after grouped citations such as `[2, 4]` began to count: answered 39/40, cited the expected
section 38/40, refused 10/10, `heldout.json` 14/16. The table shows the earlier runs.

The changes were chosen by looking at failures in `questions.json`, so its gain is optimistic. `heldout.json` was
written before the changes and **shows no gain in this count**.

**Citing the right section does not make an answer right.** Still wrong or weak after the change:

- "How do I write my own post-processing step?" is refused, although the docs cover it (adding a custom filter).
  Search does not return that section.
- "How can I see every benchmark that is available?" points to a README file and misses `lm-eval ls`.
- "How do I evaluate a model I have already loaded myself?" leads with writing a subclass, which is not needed.
- "Can I call my own Python code from inside a YAML task file?" shows the class form instead of the usual function form.

This comes from one person's reading, not an independent check. The unanswerable questions were mostly far from the
subject, so 10/10 flatters the refusal behaviour.

## Checking the answers with a judge

A second model, `llama-4-scout-17b`, reads each answer with the passages it cited and says `supported` or
`unsupported`. [judgemeter](https://github.com/aman-singh01/judgemeter) then tests that judge. Measured on
23 December 2026 on 38 answers to `questions.json`, collected fresh for this check:

| Check | Result |
|---|---|
| Called the answer supported | 23/38 |
| Same verdict in 3 runs at temperature 0 | 38/38 |
| Rejected the answer when given another question's passages | 37/38 (the other got no verdict) |
| Agreement with a second AI's labels | 57.9%, Cohen's kappa 0.00 (95% CI -0.24 to 0.28) |
| Agreement with a person's labels | not measured yet |

**The judge agreed with a second AI no better than chance.** The second set of labels (`labels-ai.csv`) was made by an AI
model reading the same passages, not by a person. It marked 33/38 supported against the judge's 23/38. That model had
seen the judge's verdicts for the first 22 answers, so those labels were not blind. The result says the two disagree,
not which one is right.

Labelling turned up a bug, since fixed: citations written as `[2, 4]` were not counted. These answers were collected
before the fix, so 3 of them were judged without some of the passages they named.

The last row is the one that matters. Until a person has labelled the answers, 23/38 is one model's opinion, not how
often askdocs is right. A judge that repeats itself can be consistently wrong, and passages from another question are
an easy case. Position bias is not tested, because the judge gets one answer at a time.

```
node eval/faithfulness.ts collect https://your-worker.workers.dev   # already done for eval/faithfulness/
node eval/faithfulness.ts judge
node eval/faithfulness.ts score                                     # needs: pip install -U judgemeter
node eval/faithfulness.ts score eval/faithfulness/labels-ai.csv     # the AI labels
```

To measure agreement, read `eval/faithfulness/to-label.md`, fill in `eval/faithfulness/labels.csv` and run `score`.

## Set up the index

```
npx wrangler vectorize create askdocs --dimensions=768 --metric=cosine
npm run embed    # embeds the passages with Workers AI and loads them
npm run deploy
npm run eval -- https://your-worker.workers.dev
```

A new index takes a few minutes before every query returns results. Passage ids are positions, so if the docs
change, recreate the index rather than adding to it.

## Docs

`corpus/` holds a copy of the project's `docs/` folder at the commit in `corpus/COMMIT`, under the MIT licence in
`corpus/LICENSE.md`.
