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

Two artifacts ship, both `not_approved`, so the release gate blocks them. No research weights ship.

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

The website explains this model at `/prism` (`apps/site/src/content/prism`). When another model takes
its place, update the figures there and run `apps/site/scripts/prism-example.py` again; for a changed
formula, `apps/site/scripts/render-prism-formulas.mjs`. The page shows only what this repository
shows, nothing from `Docuvate/prism-data`.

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

- No open collection of real German household documents was found; German training pages are
  generated, German test pages are generated or sample invoices. Release needs a check on real
  confirmed values (model arena).
- ARM64 latency and memory are not measured.
- `/extract` does not receive a plan; all of its slots are locked.
