# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Tables without drawn lines, or whose lines do not separate the cells, for the layout IR."""

from __future__ import annotations

import logging
from collections.abc import Sequence
from dataclasses import replace
from itertools import pairwise
from statistics import median

from docuvate_worker.domain.layout_ir import (
    LayoutIrBlock,
    LayoutIrCellRole,
    LayoutIrTable,
    LayoutIrTableCell,
)
from docuvate_worker.domain.models import ExtractionBlock
from docuvate_worker.infrastructure.layout.name_parts import NamedPage
from docuvate_worker.infrastructure.ml.prism.tables import Table, find_tables, shipped_model

_logger = logging.getLogger(__name__)

#: More words than this on one page are not read; a page of small print has about a third.
_MOST_WORDS = 6000
#: A drawn table gives way only if reading finds this many times its filled cells in the same place.
_MORE_CELLS = 1.5
#: Space between the outer words of a table and its frame, in heights of a word.
_AIR = 0.35


def tables_from_blocks(
    blocks: Sequence[ExtractionBlock | LayoutIrBlock],
    page: int,
    page_width_pt: float,
    page_height_pt: float,
    named: NamedPage,
) -> list[LayoutIrTable]:
    """Tables read from words and their positions.

    A table that cannot be read is left out, and so is one whose phrases look like something else,
    such as justified text or numbered clauses.
    """
    if sum(len(b.text.split()) for b in blocks) > _MOST_WORDS:
        return []
    try:
        found = find_tables(blocks, shipped_model())
    except Exception:
        # Tables are an extra; the text of the page must not be lost over them.
        _logger.exception("reading tables without lines failed on page %d", page)
        return []
    read = [_to_ir(table, page, page_width_pt, page_height_pt) for table in found if table.solid]
    return [table for table in read if named.looks_like_table(table)]


def with_read_tables(
    drawn: list[LayoutIrTable],
    blocks: Sequence[LayoutIrBlock],
    page: int,
    page_width_pt: float,
    page_height_pt: float,
    named: NamedPage,
) -> list[LayoutIrTable]:
    """The drawn tables, plus those only reading finds.

    Drawn lines are the better evidence, so they win, unless they merely frame a table or rule its
    rows and leave several cells in one.
    """
    kept = list(drawn)
    for table in tables_from_blocks(blocks, page, page_width_pt, page_height_pt, named):
        rivals = [t for t in kept if _shared(t, table) > 0]
        if any(_filled(table) < _MORE_CELLS * _filled(t, within=table) for t in rivals):
            continue
        # A drawn table that reaches well beyond the one read holds more than it.
        if any(_shared(t, table) < 0.5 * t.width * t.height for t in rivals):
            continue
        kept = [t for t in kept if t not in rivals]
        frame = rivals[0] if len(rivals) == 1 else None
        kept.append(_framed(table, frame) if frame else table)
    return sorted(kept, key=lambda t: (t.y, t.x))


def _to_ir(table: Table, page: int, page_width_pt: float, page_height_pt: float) -> LayoutIrTable:
    """A full grid: empty cells stay, so that a value keeps the column of its heading."""
    x0, top, x1, bottom = table.box
    # Some air, so that the frame does not touch letters or cut off what hangs below the line.
    air = _AIR * median(w.bottom - w.top for row in table.rows for cell in row for w in cell)
    beside = air * page_height_pt / page_width_pt
    x0, top = max(x0 - beside, 0.0), max(top - air, 0.0)
    x1, bottom = min(x1 + beside, 1.0), min(bottom + air, 1.0)
    columns = len(table.rows[0])
    edges = [x0, *table.cuts, x1]
    spans = [
        (min(w.top for cell in row for w in cell), max(w.bottom for cell in row for w in cell))
        for row in table.rows
    ]
    # Rows meet halfway between their words.
    levels = [top, *((a[1] + b[0]) / 2 for a, b in pairwise(spans)), bottom]
    rows = []
    for r, row in enumerate(table.rows):
        cells = []
        for c, cell in enumerate(row):
            height = max((w.bottom - w.top for w in cell), default=0.0)
            cells.append(
                LayoutIrTableCell(
                    text=" ".join(w.text for w in cell),
                    x=edges[c],
                    y=levels[r],
                    width=edges[c + 1] - edges[c],
                    height=max(levels[r + 1] - levels[r], 0.0),
                    font_size_pt=round(height * page_height_pt, 1) if cell else None,
                    cell_role=LayoutIrCellRole.HEADER if r < table.heads else None,
                )
            )
        rows.append(tuple(cells))
    return LayoutIrTable(page, x0, top, x1 - x0, bottom - top, tuple(rows), columns)


def _framed(table: LayoutIrTable, frame: LayoutIrTable) -> LayoutIrTable:
    """The table read, its outer cells reaching to the drawn frame where that lies further out."""
    x0, y0 = min(table.x, frame.x), min(table.y, frame.y)
    x1 = max(table.x + table.width, frame.x + frame.width)
    y1 = max(table.y + table.height, frame.y + frame.height)
    rows = []
    for r, row in enumerate(table.rows):
        cells = []
        for c, cell in enumerate(row):
            left = x0 if c == 0 else cell.x
            up = y0 if r == 0 else cell.y
            right = x1 if c == len(row) - 1 else cell.x + cell.width
            down = y1 if r == len(table.rows) - 1 else cell.y + cell.height
            cells.append(replace(cell, x=left, y=up, width=right - left, height=down - up))
        rows.append(tuple(cells))
    return replace(table, x=x0, y=y0, width=x1 - x0, height=y1 - y0, rows=tuple(rows))


def _shared(a: LayoutIrTable, b: LayoutIrTable) -> float:
    width = min(a.x + a.width, b.x + b.width) - max(a.x, b.x)
    height = min(a.y + a.height, b.y + b.height) - max(a.y, b.y)
    return max(width, 0.0) * max(height, 0.0)


def _filled(table: LayoutIrTable, within: LayoutIrTable | None = None) -> int:
    count = 0
    for cell in (cell for row in table.rows for cell in row):
        if not cell.text.strip():
            continue
        x, y = cell.x + cell.width / 2, cell.y + cell.height / 2
        inside = within is None or (
            within.x <= x <= within.x + within.width and within.y <= y <= within.y + within.height
        )
        count += inside
    return count
