# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Says for each block whether it is text, a heading, a list, a table or a running head."""

from __future__ import annotations

import logging
from collections.abc import Sequence
from dataclasses import dataclass, replace

import numpy as np

from docuvate_worker.domain.layout_ir import FontWeight, LayoutIrBlock, LayoutIrPart, LayoutIrTable
from docuvate_worker.infrastructure.ml.prism.layout import PARTS, phrases_of, shipped_model
from docuvate_worker.infrastructure.ml.prism.tables import F32

_logger = logging.getLogger(__name__)

#: Every phrase is compared with every other, so very dense pages are left alone.
_MOST_BLOCKS = 1500
#: From this chance on a phrase is called a heading.
_HEADING = 0.5
#: A table read without lines must look at least this much like one.
_TABLE = 0.35


@dataclass(frozen=True)
class NamedPage:
    blocks: list[LayoutIrBlock]
    #: (named blocks x PARTS) and the blocks they belong to; empty if the page was not read.
    chances: F32
    named: list[LayoutIrBlock]

    def looks_like_table(self, table: LayoutIrTable) -> bool:
        inside = [
            k
            for k, b in enumerate(self.named)
            if table.x <= b.x + b.width / 2 <= table.x + table.width
            and table.y <= b.y + b.height / 2 <= table.y + table.height
        ]
        if not inside:
            return True
        return float(self.chances[inside, PARTS.index("table")].mean()) >= _TABLE


def _upright(b: LayoutIrBlock) -> bool:
    turned = b.matrix is not None and max(abs(b.matrix[1]), abs(b.matrix[2])) >= 0.05  # noqa: PLR2004
    return not turned and b.rotation_deg is None


def name_parts(blocks: Sequence[LayoutIrBlock]) -> NamedPage:
    """The blocks with their part. If it cannot be told, they come back as they were."""
    nothing = NamedPage(list(blocks), np.zeros((0, len(PARTS)), dtype=np.float32), [])
    ours = [i for i, b in enumerate(blocks) if b.text.strip() and _upright(b)]
    if not 0 < len(ours) <= _MOST_BLOCKS:
        return nothing
    named = [blocks[i] for i in ours]
    fonts = None
    if all(b.font_size_pt for b in named):
        fonts = [(b.font_size_pt or 0.0, b.weight is FontWeight.BOLD) for b in named]
    try:
        chances = shipped_model().chances(phrases_of(named, fonts))
    except Exception:
        # The part is an extra; the page must not be lost over it.
        _logger.exception("naming the parts of a page failed")
        return nothing
    heading = PARTS.index("heading")
    out = list(blocks)
    for i, chance in zip(ours, chances, strict=True):
        best = int(chance.argmax())
        if best == heading and chance[heading] < _HEADING:
            best = 0
        out[i] = replace(blocks[i], part=LayoutIrPart(PARTS[best]))
    return NamedPage(out, chances, named)
