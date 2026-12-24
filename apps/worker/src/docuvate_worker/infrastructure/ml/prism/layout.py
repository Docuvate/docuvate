# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Which part of a page a phrase belongs to: text, heading, list, table, or running head and foot.

A small network looks at form, font, place and the phrases around, never at wording. It works
without fonts too, as on scans, where the height of the words stands in for the size.
"""

from __future__ import annotations

import json
import re
from collections.abc import Sequence
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
import numpy.typing as npt

from docuvate_worker.infrastructure.ml.prism.tables import F32, packed, unpacked
from docuvate_worker.infrastructure.ml.schema_fields.blocks import BlockLike

PARTS = ("text", "heading", "list", "table", "running")
MODEL_PATH = Path(__file__).resolve().parents[5] / "models" / "prism_layout" / "model.json"

_NUMBERED = re.compile(r"^(?:§+\s*\d+|\d{1,2}(?:\.\d{1,2})*\.?|[A-Z]\.|[IVX]{1,5}\.)(?:\s|$)")
_BULLET = re.compile(
    r"^(?:[•·●○■□▪\u2013\u2014\-*\uf0b7]|\(?[a-z0-9]{1,3}\)|\d{1,2}\.|[a-z]\.)(?:\s|$)"
)
_NUMBER = re.compile(r"^[-+(]?[^\w\s]?\d[\d.,:/%\s-]*\)?[^\w\s]?$")


@dataclass(frozen=True)
class Phrase:
    """A block as printed, with its font where the page tells."""

    #: Place of the block in the list it came from.
    block: int
    text: str
    x0: float
    top: float
    x1: float
    bottom: float
    size: float
    bold: bool


def phrases_of(
    blocks: Sequence[BlockLike], fonts: Sequence[tuple[float, bool]] | None = None
) -> list[Phrase]:
    out = []
    for i, b in enumerate(blocks):
        size, bold = fonts[i] if fonts else (0.0, False)
        out.append(Phrase(i, b.text.strip(), b.x, b.y, b.x + b.width, b.y + b.height, size, bold))
    return out


def _median_by_length(values: F32, lengths: F32) -> float:
    order = np.argsort(values)
    total = np.cumsum(lengths[order])
    return float(values[order][int(np.searchsorted(total, total[-1] / 2))]) or 1.0


def _own(p: Phrase) -> list[float]:
    letters = [c for c in p.text if c.isalpha()]
    words = p.text.split()
    n = max(1, len(p.text))
    return [
        p.x0,
        p.x1,
        p.top,
        p.bottom,
        p.x1 - p.x0,
        min(len(p.text), 120) / 120,
        min(len(words), 15) / 15,
        sum(c.isupper() for c in letters) / max(1, len(letters)),
        sum(w[:1].isupper() for w in words) / max(1, len(words)),
        sum(c.isdigit() for c in p.text) / n,
        float(p.text[:1].isupper()),
        float(p.text[-1:] == "."),
        float(p.text[-1:] == ":"),
        float(p.text[-1:] in (",", ";", "-")),
        float(bool(_NUMBERED.match(p.text))),
        float(bool(_BULLET.match(p.text))),
        float(bool(_NUMBER.match(p.text))),
        float(p.bold),
    ]


OWN = 18
_WAYS = ("above", "below", "right", "left")
#: Space in page widths by which neighbours in a row may overlap.
_TOUCH = -0.002
#: Left edges closer than this are one edge.
_SAME_EDGE = 0.004
#: Inputs that need the whole page, and what is told about each neighbour.
PAGE, NEAR = 11, 14
INPUTS = OWN + PAGE + 4 * NEAR


@dataclass(frozen=True)
class Around:
    """Who stands next to whom, and which phrases look the same."""

    #: (phrases x 4): the nearest phrase above, below, right and left, or -1.
    near: npt.NDArray[np.intp]
    #: Phrases of one size, weight and left edge share a number.
    style: npt.NDArray[np.intp]


def describe_phrases(phrases: Sequence[Phrase]) -> tuple[F32, Around]:
    """(phrases x INPUTS)"""
    n = len(phrases)
    out = np.zeros((n, INPUTS), dtype=np.float32)
    if not n:
        empty = np.zeros((0, len(_WAYS)), dtype=np.intp)
        return out, Around(empty, empty[:, 0])
    own = np.array([_own(p) for p in phrases], dtype=np.float32)
    box = np.array([(p.x0, p.top, p.x1, p.bottom) for p in phrases], dtype=np.float32)
    length = np.array([max(1, len(p.text)) for p in phrases], dtype=np.float32)
    height = np.maximum(box[:, 3] - box[:, 1], 1e-4)
    sizes = np.array([p.size for p in phrases], dtype=np.float32)
    seen = bool((sizes > 0).all())
    size = sizes if seen else height
    size = np.clip(size / _median_by_length(size, length), 0, 4)
    body = _median_by_length(height, length)
    bold_share = float((own[:, 17] * length).sum() / length.sum())
    middle = (box[:, 1] + box[:, 3]) / 2
    left = np.quantile(box[:, 0], 0.05)
    right = np.quantile(box[:, 2], 0.95)
    centre = (box[:, 0] + box[:, 2]) / 2
    out[:, :OWN] = own
    cross = np.minimum(box[:, None, 2], box[None, :, 2]) - np.maximum(
        box[:, None, 0], box[None, :, 0]
    )
    level = np.abs(middle[:, None] - middle[None]) < 0.5 * height[:, None]
    same_row = level.sum(1) - 1
    out[:, OWN : OWN + PAGE] = np.stack(
        [
            size,
            np.full(n, float(seen)),
            np.full(n, bold_share),
            box[:, 0] - left,
            right - box[:, 2],
            np.abs(centre - (left + right) / 2),
            np.minimum(same_row, 8) / 8,
            (box[:, 1] - box[:, 1].min()) / body / 50,
            (box[:, 3].max() - box[:, 3]) / body / 50,
            np.full(n, min(n, 200) / 200),
            np.minimum((np.abs(box[:, 0][:, None] - box[:, 0][None]) < _SAME_EDGE).sum(1), 30) / 30,
        ],
        axis=1,
    )
    down = middle[None] - middle[:, None]
    aside = box[None, :, 0] - box[:, None, 2]
    far = 10.0
    ways = (
        np.where((cross > 0) & (down < 0) & ~level, -down, far),
        np.where((cross > 0) & (down > 0) & ~level, down, far),
        np.where(level & (aside >= _TOUCH), aside, far),
        np.where(level & (aside.T >= _TOUCH), aside.T, far),
    )
    beside = np.full((n, len(_WAYS)), -1, dtype=np.intp)
    for k, distance in enumerate(ways):
        np.fill_diagonal(distance, far)
        j = distance.argmin(1)
        there = distance[np.arange(n), j] < far
        beside[:, k] = np.where(there, j, -1)
        gap = np.where(
            k < 2,  # noqa: PLR2004
            np.maximum(box[:, 1], box[j, 1]) - np.minimum(box[:, 3], box[j, 3]),
            distance[np.arange(n), j],
        )
        near = np.stack(
            [
                there,
                np.clip(gap / body, -1, 6) / 6,
                np.clip(size[j] / np.maximum(size, 0.1), 0, 3),
                own[j, 17],
                np.clip(box[j, 0] - box[:, 0], -0.5, 0.5),
                np.clip(box[j, 2] - box[:, 2], -0.5, 0.5),
                own[j, 5],
                own[j, 9],
                own[j, 11],
                own[j, 12],
                own[j, 14],
                own[j, 15],
                own[j, 16],
                np.minimum(same_row[j], 8) / 8,
            ],
            axis=1,
        )
        out[:, OWN + PAGE + k * NEAR : OWN + PAGE + (k + 1) * NEAR] = near * there[:, None]
    looks = np.stack([np.round(size, 1), own[:, 17], np.round(box[:, 0], 2)], axis=1)
    _, style = np.unique(looks, axis=0, return_inverse=True)
    return out, Around(beside, style.reshape(-1).astype(np.intp))


def second_look(x: F32, chance: F32, around: Around) -> F32:
    """The inputs, with what the first pass thought of a phrase, its neighbours and its likes."""
    padded = np.vstack([chance, np.zeros((1, chance.shape[1]), dtype=np.float32)])
    beside = padded[around.near].reshape(len(x), -1)
    count = np.bincount(around.style)
    alike = np.stack([np.bincount(around.style, c) / count for c in chance.T], axis=1)
    return np.concatenate([x, chance, beside, alike[around.style]], axis=1, dtype=np.float32)


@dataclass(frozen=True)
class Net:
    mean: F32
    std: F32
    layers: list[tuple[F32, F32]]

    def __call__(self, x: F32) -> F32:
        h = (x - self.mean) / self.std
        for k, (w, b) in enumerate(self.layers):
            h = h @ w + b
            if k + 1 < len(self.layers):
                h = np.maximum(h, 0)
        h = np.exp(h - h.max(1, keepdims=True))
        return np.asarray(h / h.sum(1, keepdims=True), dtype=np.float32)


@dataclass(frozen=True)
class LayoutModel:
    first: Net
    second: Net

    def chances(self, phrases: Sequence[Phrase]) -> F32:
        """(phrases x PARTS) for the phrases of one page."""
        x, around = describe_phrases(phrases)
        if not len(x):
            return np.zeros((0, len(PARTS)), dtype=np.float32)
        return self.second(second_look(x, self.first(x), around))


def model_to_json(model: LayoutModel) -> dict[str, Any]:
    def net(n: Net) -> dict[str, Any]:
        layers = [[packed(w), packed(b)] for w, b in n.layers]
        return {"mean": packed(n.mean), "std": packed(n.std), "layers": layers}

    return {"parts": list(PARTS), "first": net(model.first), "second": net(model.second)}


def model_from_json(data: dict[str, Any]) -> LayoutModel:
    if data.get("parts") != list(PARTS):
        raise ValueError("layout: model names other parts than this worker")

    def net(d: dict[str, Any], inputs: int) -> Net:
        layers = [(unpacked(w), unpacked(b)) for w, b in d["layers"]]
        if layers[0][0].shape[0] != inputs or layers[-1][0].shape[1] != len(PARTS):
            raise ValueError("layout: model reads other inputs than this worker")
        return Net(unpacked(d["mean"]), unpacked(d["std"]), layers)

    more = len(PARTS) * (2 + len(_WAYS))
    return LayoutModel(net(data["first"], INPUTS), net(data["second"], INPUTS + more))


@lru_cache(maxsize=1)
def shipped_model() -> LayoutModel:
    return model_from_json(json.loads(MODEL_PATH.read_text()))
