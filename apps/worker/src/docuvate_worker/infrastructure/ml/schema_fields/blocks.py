# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Extraction blocks (page-relative boxes, word- or line-level) → words for candidate building.

Native PDF blocks are single words; OCR blocks are lines. Multi-word blocks are split with
horizontal positions proportional to character counts. Block height stands in for font size, so
training and serving see the same signal whatever produced the blocks.
"""

from __future__ import annotations

from collections.abc import Iterable
from typing import Protocol

from .candidates import Word


class BlockLike(Protocol):
    page: int
    x: float
    y: float
    width: float
    height: float
    text: str


def blocks_to_words(blocks: Iterable[BlockLike]) -> list[Word]:
    words: list[Word] = []
    for b in blocks:
        lines = [ln for ln in b.text.split("\n") if ln.strip()]
        if not lines:
            continue
        line_h = b.height / len(lines)
        for li, line in enumerate(lines):
            tokens = line.split()
            total = sum(len(t) for t in tokens) + max(0, len(tokens) - 1)
            if total == 0:
                continue
            char_w = b.width / total
            top = b.y + li * line_h
            pos = 0
            for tok in tokens:
                x0 = b.x + pos * char_w
                x1 = x0 + len(tok) * char_w
                words.append(Word(tok, x0, top, x1, top + line_h, max(0, b.page - 1), line_h * 100))
                pos += len(tok) + 1
    return words
