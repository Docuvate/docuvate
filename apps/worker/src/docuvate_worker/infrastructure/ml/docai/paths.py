# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

# Registered in third-party-models.manifest.json (CI-enforced).
DOCAI_BUNDLE_ID = "docai:v0.3"
_DOCAI_MODEL_ROOT = Path(__file__).resolve().parents[5] / "models" / "docai_v0_3" / "model"
_OCR_REC_MODEL = (
    Path(__file__).resolve().parents[5] / "models" / "ocr" / "latin_PP-OCRv5_mobile_rec.onnx"
)
_NER_MODEL = Path(__file__).resolve().parents[5] / "models" / "ner_doc.int8.onnx"


@lru_cache(maxsize=1)
def docai_model_dir() -> Path:
    return _DOCAI_MODEL_ROOT


def ocr_recognition_model_path() -> Path:
    return _OCR_REC_MODEL


def ocr_recognition_keys_path() -> Path:
    """Character table of the recognition model (one character per line)."""
    return _OCR_REC_MODEL.with_suffix(".keys.txt")


@lru_cache(maxsize=1)
def ner_doc_model_path() -> Path:
    return _NER_MODEL
