# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Extract schema fields from page words with evidence boxes and calibrated confidence."""

from __future__ import annotations

from dataclasses import dataclass

from .candidates import Candidate, Word, extract_candidates, group_lines
from .encoder import TextEncoder
from .features import FieldDef, build_matrix
from .ranker import RankerModel


@dataclass
class FieldResult:
    key: str
    value: str
    confidence: float
    page: int
    bbox: tuple[float, float, float, float]
    # Below the acceptance threshold: shown as a suggestion, never as a value.
    abstained: bool


def extract_fields(
    words: list[Word],
    fields: list[FieldDef],
    model: RankerModel,
    encoder: TextEncoder,
    accept_threshold: float = 0.0,
) -> list[FieldResult]:
    lines = group_lines(words)
    cands: list[Candidate] = extract_candidates(lines)
    out: list[FieldResult] = []
    for spec in fields:
        matrix = build_matrix(spec, cands, encoder)
        best, prob = model.pick(matrix)
        if best < 0:
            continue
        c = cands[best]
        out.append(
            FieldResult(
                key=spec.key,
                value=c.value,
                confidence=round(prob, 4),
                page=c.page,
                bbox=(c.x0, c.top, c.x1, c.bottom),
                abstained=prob < accept_threshold,
            )
        )
    return out
