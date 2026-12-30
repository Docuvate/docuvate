# Third-party notices (ML models, runtimes and rule sets)

Docuvate Community Edition (SUL-1.0) bundles or downloads the third-party components below. Full license texts for SPDX-identified licenses are available from the [SPDX License List](https://spdx.org/licenses/).

## Models

### intfloat/multilingual-e5-small (MIT)

Copyright (c) Microsoft Corporation. Used for document and query embeddings. See the [model card](https://huggingface.co/intfloat/multilingual-e5-small).

### BAAI/bge-reranker-v2-m3 and int8 variant (Apache-2.0)

Copyright Beijing Academy of Artificial Intelligence (BAAI) and contributors. Used for multilingual RAG reranking. See [bge-reranker-v2-m3](https://huggingface.co/BAAI/bge-reranker-v2-m3).

### PaddleOCR PP-OCRv4 (Apache-2.0)

Copyright PaddlePaddle authors and contributors. Detection and recognition weights downloaded by PaddleOCR at runtime. See [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR).

### RapidOCR / PP-OCRv5 Latin recognition (Apache-2.0)

Copyright PaddlePaddle and RapidAI contributors. `latin_PP-OCRv5_mobile_rec.onnx` is the default text recognition; the DocAI v0.3 bundle also contains `en_PP-OCRv5_rec_mobile.onnx`. See [RapidOCR](https://github.com/RapidAI/RapidOCR).

### DocAI v0.3 CPU bundle — CORD field/link heads (CC-BY-4.0)

Field head (logistic regression), F2 stacking head, and link ranker ONNX graphs trained on [CORD-v2](https://github.com/clovaai/cord) train split only. Attribution: Clova AI Research.

### German NER layout transformer (GermEval 2014 + synthetic docs, CC-BY-4.0)

`ner_doc.int8.onnx` uses GermEval 2014 (Shared Task on Named Entity Recognition) under [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) plus Docuvate synthetic layout documents for DATE/MONEY types.

### Document kinds of the guided set-up (synthetic documents, CC-BY-4.0)

`apps/api/src/modules/setup/domain/kinds.model.json` is trained by Docuvate on synthetic pages only: own ones, some with job titles of the Bundesagentur für Arbeit from [german-job-postings](https://huggingface.co/datasets/mischeiwiller/german-job-postings), and [synthetic German clinical letters](https://huggingface.co/datasets/LukasKunhardt/synthetic-german-clinical-letters) by Lukas Kunhardt, both under [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/). The pages were set anew and reduced to average vectors.

### Qwen2.5 Instruct (Apache-2.0) via Ollama

Copyright Alibaba Cloud. GGUF artifacts are pulled through [Ollama](https://ollama.com/) (MIT) when local chat is enabled.

### deepset/xlm-roberta-base-squad2-distilled (MIT)

Copyright deepset GmbH and contributors. Optional extractive reader; see [model card](https://huggingface.co/deepset/xlm-roberta-base-squad2-distilled).

### naver-clova-ix/donut-base-finetuned-docvqa (MIT, optional GPU extra)

Copyright NAVER Corp. Optional visual DocVQA path only; not included in the default CPU worker image.

### Docling (MIT, optional extra)

Copyright IBM / Docling contributors. Layout models are resolved by the `docling` Python package when that extractor engine is enabled.

### Tesseract OCR (Apache-2.0, optional extra)

Copyright Google and contributors. Language data is provided by the host or container image, not by Docuvate.

## Runtimes used to execute models

| Component                           | License    | Role                                  |
| ----------------------------------- | ---------- | ------------------------------------- |
| ONNX Runtime (via fastembed)        | MIT        | ONNX embedding and reranker inference |
| sentence-transformers / PyTorch CPU | Apache-2.0 | Embedding fallback backend            |
| PaddlePaddle                        | Apache-2.0 | PaddleOCR inference                   |
| llama.cpp (via Ollama)              | MIT        | Local LLM inference                   |

## Training-data policy

Community Edition release images do not ship inference weights trained on FUNSD, XFUND, DocVQA, or DocILE for default product paths. The optional Donut DocVQA checkpoint is documented separately and requires the GPU `[donut]` worker extra.

## E-invoice validation

The worker image downloads these at build time (`scripts/ci/install-einvoice-rules.py`, from the [phive](https://github.com/phax/phive-rules) and ph-commons artifacts on Maven Central). The files are used unchanged, except that the installer adds the file names to four imports of the UBL schema. Their licence and notice files are in `/opt/e-invoice-rules/licences` of the image.

| Component                                                                  | License                                                | Role                       |
| -------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------- |
| EN 16931 validation artefacts 1.3.16 and 1.3.17 (CEN/TC 434)               | EUPL-1.2                                               | Business rules of the norm |
| XRechnung Schematron 2.6.0 (KoSIT)                                         | Apache-2.0                                             | German XRechnung rules     |
| ZUGFeRD / Factur-X 2.5.2 and 2.6 schemas and Schematron (FeRD, FNFE-MPE)   | Apache-2.0 (FeRD rights of use)                        | ZUGFeRD profile rules      |
| Peppol BIS Billing 3.0 rules 2026.11 (OpenPeppol)                          | Published by OpenPeppol; embeds the EUPL-1.2 CEN rules | Peppol rules               |
| UBL 2.1 (OASIS), CII D16B (UN/CEFACT), XMLDSig (W3C), XAdES (ETSI) schemas | Terms of the respective publisher                      | XML schema                 |
| SaxonC-HE (`saxonche`, Saxonica)                                           | MPL-2.0                                                | XSLT 3.0 processor         |

FeRD states in its [rights of use](https://www.ferd-net.de/en/ueber-uns/ressourcen-1/veroeffentlichungen/disclaimer-and-rights-of-use-zugferd): "For the use of the ZUGFeRD Technical Artifacts (Schemata and Schematron) the Apache 2.0 license conditions apply." As it also asks of applications: Docuvate uses information from the ZUGFeRD publication; it is reproduced with the permission of CEN and DIN, the copyright owners.
