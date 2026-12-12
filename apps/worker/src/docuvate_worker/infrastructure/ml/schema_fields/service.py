# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Bundled ranker model, exemplars from confirmed values, and one call to extract fields."""

from __future__ import annotations

import json
from collections.abc import Iterable
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from .blocks import BlockLike, blocks_to_words
from .candidates import extract_candidates, group_lines
from .encoder import E5Encoder, HashedNgramEncoder, TextEncoder
from .extract import FieldResult, extract_fields
from .features import Exemplar, FieldDef, build_matrix, signature
from .ranker import RankerModel

MODEL_PATH = Path(__file__).resolve().parents[5] / "models" / "schema_fields" / "model.json"


@dataclass(frozen=True)
class LoadedModel:
    model: RankerModel
    encoder: TextEncoder
    threshold: float


@lru_cache(maxsize=1)
def load_model(path: Path = MODEL_PATH) -> LoadedModel:
    data = json.loads(path.read_text())
    encoder: TextEncoder = (
        E5Encoder() if data.get("encoder") == "e5-small" else HashedNgramEncoder()
    )
    return LoadedModel(RankerModel.from_json(data), encoder, float(data.get("threshold", 0.0)))


@dataclass(frozen=True)
class ConfirmedValue:
    field_key: str
    value: str
    blocks: list[BlockLike]


def _norm(value: str) -> str:
    return "".join(value.split()).casefold().strip(".,:;")


def exemplars_from_confirmed(
    fields: list[FieldDef], confirmed: Iterable[ConfirmedValue], encoder: TextEncoder
) -> dict[str, list[Exemplar]]:
    """Find each confirmed value in its document and keep its context, form and layout."""
    by_key = {f.key: f for f in fields}
    out: dict[str, list[Exemplar]] = {}
    for item in confirmed:
        spec = by_key.get(item.field_key)
        if spec is None or not item.value.strip():
            continue
        cands = extract_candidates(group_lines(blocks_to_words(item.blocks)))
        want = _norm(item.value)
        matrix = build_matrix(
            FieldDef(spec.key, spec.label, spec.field_type, spec.description), cands, encoder
        )
        for i, c in enumerate(cands):
            if _norm(c.value) == want:
                out.setdefault(spec.key, []).append(
                    Exemplar(f"{c.above} {c.left}".strip(), c.value, signature(matrix[i]))
                )
                break
    return out


def run_schema_fields(
    blocks: list[BlockLike], fields: list[FieldDef], confirmed: list[ConfirmedValue]
) -> tuple[str, list[FieldResult]]:
    loaded = load_model()
    learned = exemplars_from_confirmed(fields, confirmed, loaded.encoder)
    for spec in fields:
        spec.exemplars = [*spec.exemplars, *learned.get(spec.key, [])]
    words = blocks_to_words(blocks)
    results = extract_fields(words, fields, loaded.model, loaded.encoder, loaded.threshold)
    return loaded.model.version, results
