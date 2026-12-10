# AI models and ports

For the shipped third-party model inventory (revision, license, size, purpose), see [`THIRD_PARTY_MODELS.md`](../THIRD_PARTY_MODELS.md) and [`third-party-models.manifest.json`](../third-party-models.manifest.json).

Docuvate keeps model choices behind **ports** so CPU-first self-hosting stays the default.

Per-tenant **ML feature flags** (exact answers, smart duplicates, learned value types, and related env vars) are documented in [ML feature flags](./ml-feature-flags.md) ([DE](./ml-feature-flags.de.md)). Community Edition **0.1.0 beta** ships ONNX int8 **`multilingual-e5-small`** as the central encoder. Document chat is not part of Community Edition; it belongs to Docuvate Enterprise and Cloud, which are not yet generally available.

| Capability | Port / adapter | Default model or backend | Notes |
| --- | --- | --- | --- |
| PDF text (born-digital) | Worker `PipelineExtractor` → `pdfplumber` | No ML | Text layer + word boxes normalized 0–1 in `ExtractionBlock` |
| OCR and layout blocks (scans) | Worker `PipelineExtractor` → PaddleOCR | PP-OCRv4 mobile (`german` → latin multilingual) | DE Belege-first; Latin script covers German + English on receipts |
| Structured fields (heuristic) | Worker extract pipeline | Regex on extracted text | amount, date, vendor line |
| Document embeddings | Worker `/extract` (central representation) | `intfloat/multilingual-e5-small` (MIT; ONNX Runtime int8 CPU, pinned HF revision) | int8 units in `document_representation_*`; tune `DOCUVATE_ENCODER_INTRA_OP_THREADS` / `OMP_NUM_THREADS`; background re-index via `GET /v1/settings/encoder-reindex`; see `docs/ml-pipeline.md` |
| Tag suggestions (semantic) | `ApplyEmbeddingSuggestionsUseCase` | Document mean vector from representation | NEST + centroid fallback; no `/embed` on upload |
| Label vocabulary (structure) | `GET /labels/recommendations` | Heuristics on extraction + centroid/name similarity | New labels, merge/rename hints; dismiss/accept; user `label_recommendation_blocklist` |
| Label map (structure) | `GET /labels/map` | PCA 3D on stored `document_embeddings` + tag centroids; web renders convex hulls / spheres per label | CPU-only projection in API |
| Tag / correspondent matching (rules) | `ApplyLabelMatchingUseCase` | User-defined patterns | Algorithms: any, all, exact, regex |
| Duplicate similarity | `ApplyExactDuplicateDetectionUseCase` (inline) + optional `ApplyFuzzyDuplicateDetectionUseCase` (queue) | SHA-256 of file bytes + SHA-256 of normalized extracted text (inline, indexed); optional embedding classifier when the workspace setting `duplicateDetection` is `similar` | Workspace setting `duplicateDetection`: `off` skips detection, `exact` (default) runs hashes only, `similar` also enqueues the fuzzy job on `document-duplicate-detection`. See `apps/api/scripts/duplicate-detection-benchmark.mts` for cost/precision table. |
| Optional OCR fallback | `EXTRACTOR_ENGINE=tesseract` | Tesseract `deu+eng` | Not in default compose image; install `[tesseract]` extra |
| Future receipt OCR | `DonutStub` registry hook | Donut (phase 2) | Not enabled in MVP |
| Layout PDF (optional) | Worker `docling` engine | Docling | PyTorch + models — optional extra `[docling]`, listed in Settings/Arena when absent |

## Why PaddleOCR instead of Docling (for now)

Docling gives strong layout semantics but depends on **PyTorch** and multi-hundred-MB models, which makes the default worker image heavy on Mac/ARM CPU compose. **PaddleOCR PP-OCRv4 mobile** is the single shipped default for scans; Docling can be added later as an optional engine behind the same `ExtractorEngine` port.

## Per-user engine (Settings / Arena)

- `user_preferences.preferred_extractor_engine` (default `pipeline`) steuert Upload-Extraktion via API → Worker `engine` override.
- **Arena** speichert `extraction_arena_ratings` und optional `arena_winner_engine`; Toggle „Arena-Gewinner als Standard“ in `/settings`.

## Environment

- `WORKER_URL`, `WORKER_SECRET`: API → worker extract/embed
- `EXTRACTOR_ENGINE`: globaler Worker-Fallback (`pipeline` default, oder `tesseract` mit `[tesseract]` extra)
- `PDF_NATIVE_MIN_CHARS`: threshold for skipping OCR on PDFs (default `80`)
- `PADDLE_OCR_LANG`: PaddleOCR language (default `german`; maps to PP-OCRv4 `latin` rec — no separate `german+en` pack)
- Docker Desktop: allocate **~6 GiB** RAM for the default stack.
- Embeddings and OCR run on CPU; no GPU required for MVP compose stack

## Background retrain and model registry

The optional model registry (versioned training data, canary promotion and rollback) is off by default. Default inference is unchanged until `MLOPS_REGISTRY_ENABLED=true`.

## Follow-ups

- Docling engine optional extra: paragraph/table blocks and WYSIWYG editing fidelity
- Donut for receipt-specific fields
- Dedicated duplicate review merge (metadata copy) beyond dismiss + manual delete
- pgvector index when embedding corpus grows
