# ML feature flags (Community Edition 0.1.0 beta)

Docuvate Community Edition exposes optional machine-learning features as **per-tenant feature flags**. Each flag has an installation-wide default (environment variables on the API container) and optional **per-tenant overrides** stored in the database. Signed-in clients receive the resolved values from `GET /v1/remote-config`. Installation administrators can set overrides with `PATCH /v1/admin/users/{userId}/feature-flags`.

This document describes the ML flags shipped in **0.1.0 beta**, related environment variables, RAM guidance, and encoder re-indexing after an embedding upgrade.

See also [Self-hosting](./self-hosting.md) (Compose operations) and [AI models and ports](./ai-models.md) (models and ports).

Document chat is not part of Community Edition. It belongs to Docuvate Enterprise and Cloud, which are not yet generally available.

## Flag reference

Remote-config keys use **camelCase** (for example `exactAnswers`). Database override rows use **snake_case** keys (for example `exact_answers`).

| Remote-config key | Default (0.1.0 beta) | `DOCUVATE_FEATURE_*` env var | What it enables |
| --- | --- | --- | --- |
| `exactAnswers` | off | `DOCUVATE_FEATURE_EXACT_ANSWERS` | Structured fact index (amounts, counts, dates) built on upload. Community Edition ships no chat or question answering on top of it. |
| `answerAbstention` | off | `DOCUVATE_FEATURE_ANSWER_ABSTENTION` | Abstention gate for low-confidence fact matches. Used for question answering, which is not part of Community Edition. |
| `smartDuplicates` | off | `DOCUVATE_FEATURE_SMART_DUPLICATES` | Template-subtracted duplicate **hints** in addition to content-hash matching. Hints are UI-only; Docuvate does not auto-merge or delete documents. |
| `learnedValueTypes` | **on** | `DOCUVATE_FEATURE_LEARNED_VALUE_TYPES` | Learned value-type classification for global field suggestions (`amount`, `date`, `vendor`). Set the env var to `false` to abstain on those suggestions installation-wide (no regex fallback). |
| `layoutKeyValueRoles` | off (**experimental**) | `DOCUVATE_FEATURE_LAYOUT_KEY_VALUE_ROLES` | Layout key/value role head on passage embeddings (key vs value linking on OCR boxes). Experimental; default stays off until you enable it per installation or tenant. |

Other installation flags (`layoutReconstructionCompare`, `sourceConnectors`, `experimentalResearchModels`) remain documented in [Self-hosting](./self-hosting.md).

### Enabling flags

1. **Installation default:** set the corresponding `DOCUVATE_FEATURE_*` variable to `true` (or `1` / `yes`) in `.env` and restart the API (Compose recreates the `api` service).
2. **Per tenant:** use the admin API override endpoint or future UI; overrides win over env defaults.
3. **Web app:** after sign-in, the UI reads resolved flags from remote config (no separate toggle for most ML flags in 0.1.0 beta).

`learnedValueTypes` is special: when the env var is **unset**, the installation default is **on**. Explicit `false`, `0`, or `no` turns it off.

### Flag interactions

- `answerAbstention` is meaningful only together with `exactAnswers`.
- When `smartDuplicates` is on, embedding-based duplicate detection is skipped to avoid competing signals.

## RAM

### Default stack

```bash
docker compose up -d
```

Runs API, worker, PostgreSQL, MinIO, Valkey, and supporting jobs.

**Host RAM:** plan **≥ ~6 GiB** for Compose `mem_limit` totals plus the OS (matches `scripts/quickstart.sh` guidance for the CPU-only profile).

### Measured component budget (CPU baseline)

Typical resident set sizes on a idle-to-light workload (your mileage varies with corpus size and concurrency):

| Component | Typical RSS |
| --- | ---: |
| Worker with ONNX int8 **`multilingual-e5-small`** + OCR / reranker headroom | **~0.9–1.2 GiB** |
| API + web + Postgres + Valkey + MinIO (idle stack) | ~1.5–2.5 GiB |

The central document encoder uses **`intfloat/multilingual-e5-small`** as **ONNX Runtime int8 on CPU** (~118 MiB weights on disk). Tune CPU threads with **`DOCUVATE_ENCODER_INTRA_OP_THREADS`** and **`OMP_NUM_THREADS`**.

## Encoder upgrade and background re-index

When the worker embedding model or revision changes (for example switching to the pinned ONNX int8 **`614241f622f53c4eeff9890bdc4f31cfecc418b3-onnx-int8`** revision), new uploads get fresh vectors immediately. Existing documents may still carry an older **`encoder_revision`** on stored representations.

After upgrade, the API enqueues **per-tenant background re-index jobs** (BullMQ, idempotent per tenant and document). Re-embedding runs without blocking uploads. Signed-in users can monitor progress:

```http
GET /v1/settings/encoder-reindex
```

Re-index status includes counts of pending and completed documents for the current tenant. Large libraries may take hours on CPU; leave worker and API running until the queue drains.

## Related environment variables

| Variable | Role |
| --- | --- |
| `DOCUVATE_FEATURE_EXACT_ANSWERS` | Installation default for `exactAnswers` |
| `DOCUVATE_FEATURE_ANSWER_ABSTENTION` | Installation default for `answerAbstention` |
| `DOCUVATE_FEATURE_SMART_DUPLICATES` | Installation default for `smartDuplicates` |
| `DOCUVATE_FEATURE_LEARNED_VALUE_TYPES` | Installation default for `learnedValueTypes` (unset → on) |
| `DOCUVATE_FEATURE_LAYOUT_KEY_VALUE_ROLES` | Installation default for `layoutKeyValueRoles` |
| `DOCUVATE_ENCODER_INTRA_OP_THREADS` | ONNX Runtime `intra_op` threads for the document encoder (worker) |
| `OMP_NUM_THREADS` | CPU thread cap (worker / encoder) |

Third-party model names, sizes, and licenses are listed in **`THIRD_PARTY_MODELS.md`** in the repository root (Community Edition).

## Community Edition scope

This reference applies to **Docuvate Community Edition** only. Enterprise-only features are not covered here.
