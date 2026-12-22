# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Source units: verifiable spans of the stored layout blocks, with stable ids and boxes.

Coordinates stay page-relative (0..1) for evidence. Distances need the physical aspect ratio, so a
page without a known size has no valid geometry: it is reported as unknown, never guessed.
"""

from __future__ import annotations

import hashlib
from collections.abc import Iterable, Mapping
from dataclasses import dataclass

from docuvate_worker.infrastructure.ml.schema_fields.blocks import BlockLike, blocks_to_words
from docuvate_worker.infrastructure.ml.schema_fields.candidates import (
    extract_candidates,
    group_lines,
    line_segments,
)

#: A page with more spans than this is not scored (reported, never silently truncated).
MAX_UNITS_PER_DOCUMENT = 4000
MAX_PAGE_SIDE = 1e6


@dataclass(frozen=True)
class SourceUnit:
    unit_id: str
    text: str
    #: Zero-based page index.
    page: int
    #: (x0, y0, x1, y1), page-relative.
    box: tuple[float, float, float, float]
    #: Format class of the span (date | currency | text); used only to validate typed values.
    kind: str = "text"


def unit_id(text: str, page: int, box: tuple[float, float, float, float], ordinal: int = 0) -> str:
    raw = f"{page}|{box[0]:.5f}|{box[1]:.5f}|{box[2]:.5f}|{box[3]:.5f}|{text}|{ordinal}"
    return hashlib.sha1(raw.encode(), usedforsecurity=False).hexdigest()[:16]


def units_from_blocks(blocks: Iterable[BlockLike]) -> list[SourceUnit]:
    """Gap-separated phrases (labels included) plus the typed spans inside them."""
    lines = group_lines(blocks_to_words(blocks))
    spans: list[tuple[str, int, tuple[float, float, float, float], str]] = []
    for line in lines:
        for segment in line_segments(line):
            box = (
                min(w.x0 for w in segment),
                min(w.top for w in segment),
                max(w.x1 for w in segment),
                max(w.bottom for w in segment),
            )
            spans.append((" ".join(w.text for w in segment), line.page, box, "text"))
    spans.extend(
        (c.value, c.page, (c.x0, c.top, c.x1, c.bottom), c.kind) for c in extract_candidates(lines)
    )

    by_place: dict[tuple[str, int, tuple[float, ...]], SourceUnit] = {}
    for raw, page, box, kind in spans:
        text = raw.strip()
        if not text:
            continue
        key = (text, page, tuple(round(v, 5) for v in box))
        known = by_place.get(key)
        # The typed reading of a span wins over the plain-phrase reading of the same span.
        if known is None or (known.kind == "text" and kind != "text"):
            by_place[key] = SourceUnit(unit_id(text, page, box), text, page, box, kind)
    return sorted(by_place.values(), key=lambda u: (u.page, u.box[1], u.box[0], u.unit_id))


def page_sizes(pages: Iterable[Mapping[str, float]] | None) -> dict[int, tuple[float, float]]:
    """{zero-based page: (width, height)} for pages with a usable physical size."""
    out: dict[int, tuple[float, float]] = {}
    for p in pages or []:
        width, height = float(p.get("width", 0)), float(p.get("height", 0))
        number = int(p.get("page", 0))
        if (
            number >= 1
            and width > 0
            and height > 0
            and width < MAX_PAGE_SIDE
            and height < MAX_PAGE_SIDE
        ):
            out[number - 1] = (width, height)
    return out


def type_compatible(unit: SourceUnit, field_type: str) -> bool:
    """Deterministic format validation: a date field only takes a date span, and so on."""
    if field_type == "date":
        return unit.kind == "date"
    if field_type == "currency":
        return unit.kind == "currency"
    if field_type == "number":
        return any(c.isdigit() for c in unit.text) and unit.kind != "date"
    return not unit.text.endswith(":")
