# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Plain text files as pages on a fixed line grid.

The editor draws the same grid (apps/web-next/src/editor/textPages.js), so blocks lie on the
lines the user sees. Both sides are tested against tests/fixtures/text_pages.json.
"""

from __future__ import annotations

import codecs
import re

from docuvate_worker.domain.models import ExtractionBlock

TEXT_COLS = 90
TEXT_ROWS = 60
TEXT_MARGIN_X = 0.08
TEXT_MARGIN_Y = 0.06
TEXT_PAGE_SIZE_PT = (595.0, 842.0)
# Structure of the first pages is enough to work with; the full text stays searchable.
_MAX_BLOCK_PAGES = 50


def decode_text(content: bytes) -> str:
    """UTF-8 or UTF-16 with BOM, otherwise Windows-1252 (common for older German files)."""
    if content.startswith((codecs.BOM_UTF16_LE, codecs.BOM_UTF16_BE)):
        return content.decode("utf-16", errors="replace")
    try:
        return content.decode("utf-8-sig")
    except UnicodeDecodeError:
        return content.decode("cp1252", errors="replace")


def _wrap(line: str) -> list[str]:
    rest = line.replace("\t", "    ").rstrip()
    out: list[str] = []
    while len(rest) > TEXT_COLS:
        space = rest.rfind(" ", 0, TEXT_COLS + 1)
        lead = len(rest) - len(rest.lstrip(" "))
        cut = space if space > lead else TEXT_COLS
        out.append(rest[:cut].rstrip())
        rest = rest[cut + 1 :] if rest[cut] == " " else rest[cut:]
    out.append(rest)
    return out


def paginate_text(text: str) -> list[list[str]]:
    """Pages of at most ``TEXT_ROWS`` lines; always at least one page."""
    normalized = re.sub(r"\r\n?|\f", "\n", text).rstrip("\n")
    lines = [part for line in normalized.split("\n") for part in _wrap(line)]
    return [lines[i : i + TEXT_ROWS] for i in range(0, len(lines), TEXT_ROWS)]


def text_line_blocks(text: str) -> tuple[ExtractionBlock, ...]:
    """One block per printed line."""
    cell = (1 - 2 * TEXT_MARGIN_X) / TEXT_COLS
    height = (1 - 2 * TEXT_MARGIN_Y) / TEXT_ROWS
    blocks: list[ExtractionBlock] = []
    for page, lines in enumerate(paginate_text(text)[:_MAX_BLOCK_PAGES], start=1):
        for row, line in enumerate(lines):
            shown = line.strip()
            if not shown:
                continue
            indent = len(line) - len(line.lstrip())
            blocks.append(
                ExtractionBlock(
                    page=page,
                    x=TEXT_MARGIN_X + indent * cell,
                    y=TEXT_MARGIN_Y + row * height,
                    width=len(shown) * cell,
                    height=height,
                    text=shown,
                    block_index=len(blocks) + 1,
                )
            )
    return tuple(blocks)
