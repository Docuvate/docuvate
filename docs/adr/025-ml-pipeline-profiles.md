# ADR 025: ML pipeline profiles and the Prism schema-field ranker

Status: accepted (Legacy is the default; no Prism artifact is released)
Date: 2026-12-22

## Context

A challenger ranker for schema fields (Prism) has to run next to the incumbent without changing
how Docuvate behaves by default, with an administrator deciding per instance which one runs.

## Decision

- Two built-in presets, `legacy` (default) and `prism`, are resolved into one binding per slot.
  Only `schema-field-ranker` has a second implementation. All other slots are shown as locked.
  The per-user OCR engine choice stays a separate setting.
- A profile is an immutable, numbered revision (`ml_pipeline_profiles`, `ml_pipeline_bindings`,
  protected by triggers). Revision 0 is the built-in Legacy preset and is not stored.
  `ml_pipeline_state` names the active and the candidate revision and has a version number for
  optimistic concurrency.
- A job stores the revision that was active when it was enqueued
  (`job_outbox.ml_profile_revision`; absent means Legacy). Retries keep it.
- A binding names implementation, artifact and artifact digest, and the encoder space. The worker
  checks them per request. If they cannot be served, the API runs Legacy and records a `fallback`
  run with the reason. It never substitutes another artifact.
- `PRODUCTION_RELEASE_GATE` blocks activation of fixtures, unverified commercial licences,
  unapproved and uncalibrated artifacts. There is no environment switch around it.
- A candidate revision runs as `shadow` (counts only) or `review` (suggestions with page and box,
  written only when a person accepts them). Both need the experimental-research-models flag, which
  is per workspace; "Ausprobieren" turns it on for the administrator's own workspace only.
- The page lists models with the one action that can succeed: activate if released, else try out.
  Variants, drafts and revisions are folded away under "Erweitert".
- Recognition never replaces a confirmed value. This includes a new extraction
  (`saveExtraction`), which before this change deleted confirmed values.
- `document_ml_runs` holds counts and timings only, no document text.

## Prism

Code: `apps/worker/src/docuvate_worker/infrastructure/ml/prism/`. Values are always taken from
source units with page and box; without geometry nothing is invented. Artifacts are JSON
(`manifest.json`, `weights.json`) with checksum, encoder revision, licence and calibration; no
pickle. Trainer and benchmark: `eval/prism/`.

All artifacts that ship are `not_approved`, so the release gate blocks them. No research weights ship.

### Fusion (`prism.fusion`, artifact `prism-fusion-1`)

The app offers this one as "Prism". It replaces nothing in the code: the direct, relation and dual
paths stay for comparison and for stored profiles that name them.

- `options.py` lists what is written like a date, an amount, a number or a phrase, with the nearest
  words to the left and above. It decides form only, never meaning.
- `fusion.py` scores every option with one small network (48 hidden units, NumPy). Its inputs are
  form, place, learned similarity of the field name with the surrounding words (character n-grams)
  and the comparison with up to three values a person confirmed in other documents.
- It needs no E5 vectors. E5 was measured as an extra input and brought nothing on unseen fields.
- `not in the document` competes as an answer of its own.
- The confirmed examples come from the documents most like the one being read, not from the newest
  ones: shared words, rare ones counting most, out of the 40 latest confirmed documents per field.
  In a simulated archive with papers of many senders in mixed order this raised right answers from
  about 65 % to about 75 % with the same model; wrong ones went from about 2 % to between 2 % and
  3 %. The Legacy ranker keeps the newest examples: on real papers its wrong answers nearly doubled
  with this choice.
- The limit for accepting a value comes from document sources held out of training. A field name the
  model does not know is only suggested unless a confirmed example exists.
- Weights are 0.7 MB of JSON with checksum. `DATA_SOURCES.md` next to them carries the attribution.
- Data, trainer and benchmark live in the private repository `Docuvate/prism-data`.

Test: 1,248 documents from ten sources, average over sources, three confirmed examples per field:

|        | Filled in right | Filled in wrong |
| ------ | --------------: | --------------: |
| Legacy |            37 % |           6.2 % |
| Fusion |            57 % |           2.4 % |

On 260 real Portuguese receipts, added after training: Legacy 32 % and 10.9 %, Fusion 51 % and 1.9 %.
"Legacy" is the bare ranker with its own limit, without the label search that follows it in the app.

### `prism-fusion-4` (2026-12-24)

Same path and network size, more to go by. A model file names its inputs, so `prism-fusion-1` keeps
running and answers as before.

- Options now include parts of sentences ("Der Mieter _Karl Brandt_ zahlt …"). Only models trained
  with them are offered them.
- Each option also carries the words to its right, the head of its table column, whether it serves as a
  caption for other values, and whether it takes part in a sum on the page (net + tax = total). These
  are facts about the page; which field they speak for is learned.
- Name and description of a field are weighed separately, so a long description does not hide a
  short name.
- `matching.py` decides all fields of a document together: a value taken by one field is less likely
  for another. Fields that ask for the same thing may share a value.
- Training pages were also shown with their captions in other words and languages.
- The acceptance limit comes from four models that each left out other sources and fields, and has to
  hold when the mix of sources changes. Questions with and without a confirmed example have
  separate limits.

- Places that print one value share its probability. Training rewards the sum over all right places, so a
  number in the head and the footer used to look half as certain as it was.
- A confirmed example also tells its page and whether the value was a whole phrase or a part of one. An
  answer that fits the examples in label, place and extent is trusted more; how much is fitted together
  with the calibration.

Test on seven sources that no earlier model or setting was measured on, average over sources, asked once
through this worker:

|                               | No example: right | wrong | 3 examples: right | wrong |
| ----------------------------- | ----------------: | ----: | ----------------: | ----: |
| Legacy                        |               3 % |  15 % |              39 % |  12 % |
| prism-fusion-1                |              15 % | 2.8 % |              41 % | 3.1 % |
| prism-fusion-3 (never merged) |              21 % | 1.2 % |              54 % | 2.9 % |
| prism-fusion-4                |              36 % | 0.7 % |              65 % | 2.6 % |

Part of the gain is that training now has pages of the same makers as five of these sources. On the two that
say most about unknown papers, with three examples: `eurodocbench`, a benchmark no training page is related
to, 70 to 73 % right and 4.7 to 4.9 % wrong; real council papers of a town left out of training 61 to 80 %
right and 8.3 to 8.9 % wrong (Legacy 78 % and 9.5 %).

Where every paper of a sender looks the same, Legacy can still be ahead: on council papers of another town it
filled in 89 % right and 2.2 % wrong, a model trained without any council papers 81 % and 3.5 %. The model is
for trying out and comparing in the arena; it is not approved.

### `prism-fusion-6` (2026-12-24)

Same path and network size. New is what it is offered and four pieces of arithmetic around the network.
`prism-fusion-1` and `prism-fusion-4` answer as before. `prism-fusion-5` was a research step and never shipped.

- **More to choose from.** Beginnings and ends of a phrase ("Smith Ltd | Invoice No: 12"), text over up to three
  lines, amounts in any currency. A text field may hold a date or an amount. 98 % of values can be chosen (94 %).
- **Pages laid over each other** (`registration.py`). Wordings that occur once on the example and on the page show how
  far things have moved, so the place of a confirmed value is known even below a longer table.
- **Sums** (`sums.py`). Which three fields add up is learned from their names. Values that add up support each other;
  a page that does not add up loses nothing, and no value is ever computed.
- **Slanted pages** (`skew.py`) are laid straight before they are read. Evidence keeps its original place.
- **Without a confirmed example** parts of a sentence are held less likely than training made them look.
- Example values of a field from the marketplace are compared with the options.
- One day or one amount in two notations is one value.

Measured on 29 sources, each answered by a model that never saw it. These sources had been used in earlier rounds, so this is
development evidence and no test. Mean over sources, right / wrong:

|                | No example | 3 examples | 3 examples, real papers |
| -------------- | ---------: | ---------: | ----------------------: |
| Legacy         |  2.9 / 3.6 | 60.4 / 7.3 |              51.3 / 6.3 |
| prism-fusion-4 | 17.7 / 0.5 | 78.6 / 2.9 |              68.6 / 6.0 |
| prism-fusion-6 |  7.6 / 0.0 | 82.3 / 2.0 |              74.1 / 4.0 |

It fills in less without an example: its limit there is stricter, and at the same small share of mistakes it is behind
`prism-fusion-4`. Its first suggestion is as good. Letters misread by OCR go straight into wrong values (3 % of them: 9 % wrong),
because blocks carry no OCR confidence. It is not approved.

A second training run with another seed gives 82.9 / 2.1 and 75.1 / 4.0 with three examples. Cost on two x86 cores after the
text has been read, on 216 papers: median 30 ms without examples and about 110 to 140 ms with three (`prism-fusion-4`: 25 and 54 ms),
95th percentile 0.15 and 0.9 s. ARM is not measured.

### On the website

`/prism` (`apps/site/src/content/prism`) explains one model. When another model takes its place, update the
figures there and run `apps/site/scripts/prism-example.py` again; for a changed formula,
`apps/site/scripts/render-prism-formulas.mjs`. The page shows only what this repository shows, nothing from
`Docuvate/prism-data`.

### Synthetic (`prism-synthetic-1`)

Trained only on pages generated by
`eval/prism/make_synthetic.py --groups 60 --seed 1` (`train.py --seed 1` reproduces it). It exists
so models can be compared on real confirmed values.

## Comparing models

`FIELD_MODEL_TRIAL_PORT` runs one model on one document with confirmed values and returns verdicts,
not values. It shares `FieldAnswersService` with processing, so it measures what processing would
write. It writes nothing and leaves out the document's own confirmations and corrections. The core
has no page for it; the hosted edition builds its model arena on it.

## Open

- A value typed in by hand teaches Prism nothing: only confirmations and corrections with a marked place become
  examples (`exemplars` in `pg-ml-pipeline.repository.ts`). Finding the typed text on the page would close this.
- No open collection of real German household documents was found; German training pages are
  generated, German test pages are generated or sample invoices. Release needs a check on real
  confirmed values (model arena).
- ARM64 latency and memory are not measured.
- `/extract` does not receive a plan; all of its slots are locked.
