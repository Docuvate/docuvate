# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Which label of a given set fits a document, without a single example.

A label is its name and description, a document its words, those in large print or at the top once
more, and the shape of the page. Both are projected into one small space. Within a set the labels
compete with each other and with "none of these". The model never makes up a label.
"""

from __future__ import annotations

import json
import re
import zlib
from collections.abc import Sequence
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np

from docuvate_worker.infrastructure.ml.prism.tables import F32, packed, unpacked
from docuvate_worker.infrastructure.ml.schema_fields.blocks import BlockLike

DIM = 1 << 13
MODEL_PATH = Path(__file__).resolve().parents[5] / "models" / "prism_labels" / "model.json"
#: Pages that are read; what a paper is stands at its start.
PAGES = 2

_WORD = re.compile(r"[^\W\d_]{2,}")
_GRAM, _GRAM_WEIGHT = 4, 0.35
_TOP, _LARGE, _LARGER, _HEAD_WEIGHT = 0.35, 1.25, 1.2, 3.0
_SHAPE_WEIGHT = 4.0

Bag = dict[int, float]


@lru_cache(maxsize=200_000)
def _slot(text: str) -> int:
    return zlib.crc32(text.encode()) % DIM


def add_words(text: str, bag: Bag, weight: float = 1.0) -> None:
    for word in _WORD.findall(text.casefold()):
        at = _slot("w" + word)
        bag[at] = bag.get(at, 0.0) + weight
        padded = f"<{word}>"
        for i in range(len(padded) - _GRAM + 1):
            at = _slot(padded[i : i + _GRAM])
            bag[at] = bag.get(at, 0.0) + weight * _GRAM_WEIGHT


def dense(bag: Bag) -> F32:
    out = np.zeros(DIM, dtype=np.float32)
    if bag:
        out[list(bag)] = np.sqrt(np.fromiter(bag.values(), dtype=np.float32))
        out /= float(np.linalg.norm(out))
    return out


def describe_paper(
    blocks: Sequence[BlockLike], page_ratio: float, page_count: int
) -> tuple[Bag, Bag]:
    """Words at the top or in large print with the shape of the page, and all words."""
    first = min((b.page for b in blocks), default=1)
    near = [b for b in blocks if b.page < first + PAGES and b.text.strip()]
    head: Bag = {}
    body: Bag = {}
    if not near:
        return head, body
    heights = np.array([b.height for b in near])
    usual = float(np.median(heights))
    big = max(float(np.quantile(heights, 0.9)), _LARGER * usual)
    for b in near:
        if b.page == first and (b.y < _TOP or b.height > _LARGE * usual):
            add_words(b.text, head, _HEAD_WEIGHT if b.height >= big else 1.0)
        add_words(b.text, body)
    digits = float(np.mean([any(c.isdigit() for c in b.text) for b in near]))
    for shape in (
        f"@ratio{min(int(page_ratio * 2), 9)}",
        f"@lines{min(int(np.log2(len(near) + 1)), 9)}",
        f"@num{int(digits * 5)}",
        f"@pages{min(page_count, 3)}",
    ):
        head[_slot(shape)] = _SHAPE_WEIGHT
    return head, body


def describe_label(name: str, description: str) -> Bag:
    bag: Bag = {}
    add_words(name, bag, 3.0)
    add_words(description, bag)
    return bag


@dataclass(frozen=True)
class LabelModel:
    head: F32
    body: F32
    label: F32
    scale: F32
    none: float

    def scores(self, papers: Sequence[tuple[Bag, Bag]], labels: Sequence[Bag]) -> F32:
        """(papers x labels), relative to "none of these"."""
        meant = np.stack([dense(b) @ self.label for b in labels])
        out = np.zeros((len(papers), len(labels)), dtype=np.float32)
        for i, (head, body) in enumerate(papers):
            seen = self.scale[0] * (dense(head) @ self.head)
            seen = seen + self.scale[1] * (dense(body) @ self.body)
            out[i] = meant @ seen - self.none
        return out


def chances(scores: F32) -> F32:
    """(papers x labels of one set): probability of each label; the rest belongs to "none"."""
    top = np.maximum(scores.max(1, keepdims=True), 0.0)
    e = np.exp(scores - top)
    return np.asarray(e / (e.sum(1, keepdims=True) + np.exp(-top)), dtype=np.float32)


def model_to_json(m: LabelModel) -> dict[str, Any]:
    parts = {"head": m.head, "body": m.body, "label": m.label, "scale": m.scale}
    return {**{k: packed(v) for k, v in parts.items()}, "none": m.none}


def model_from_json(data: dict[str, Any]) -> LabelModel:
    head, body, label, scale = (unpacked(data[k]) for k in ("head", "body", "label", "scale"))
    if not head.shape == body.shape == label.shape or head.shape[0] != DIM:
        raise ValueError("labels: model reads other inputs than this worker")
    return LabelModel(head, body, label, scale, float(data["none"]))


@lru_cache(maxsize=1)
def shipped_model() -> LabelModel:
    return model_from_json(json.loads(MODEL_PATH.read_text()))
