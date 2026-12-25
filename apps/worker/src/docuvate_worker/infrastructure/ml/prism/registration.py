# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Where a confirmed value would stand if this page were the example.

Both pages are laid over each other by what they share, like two maps. Every wording that occurs
once on each of them is an anchor. Its shift tells how the page moved around it, and the weighted
median of the shifts near the value tells where the value went. A longer table above moves all that
follows, and the anchors around the value move with it.
"""

from __future__ import annotations

from collections import Counter
from collections.abc import Mapping, Sequence
from dataclasses import dataclass

import numpy as np
import numpy.typing as npt

from .options import Option, plain

F64 = npt.NDArray[np.float64]
#: page, left, top, right
Place = tuple[int, float, float, float]
Anchors = Mapping[str, Place]

_SHORTEST = 3
#: How far an anchor counts, across and down, in page widths and heights.
_ACROSS, _DOWN = 0.3, 0.05
#: From these distances on an option stands somewhere else. Rows are closer than columns.
_ASIDE, _ROW = 0.1, 0.01


@dataclass(frozen=True)
class Expected:
    place: Place
    #: Sum of the weights of the anchors: 0 without any, above 1 with one close by.
    evidence: float


def anchors_of(options: Sequence[Option]) -> dict[str, Place]:
    """Wordings that occur once in a document, and where."""
    texts = [plain(o.text) for o in options]
    count = Counter(texts)
    return {
        text: (o.page, o.box[0], o.box[1], o.box[2])
        for text, o in zip(texts, options, strict=True)
        if count[text] == 1 and len(text) >= _SHORTEST
    }


def _median(values: F64, weights: F64) -> float:
    order = np.argsort(values, kind="stable")
    total = np.cumsum(weights[order])
    return float(values[order][int(np.searchsorted(total, total[-1] / 2))])


def expect(old: Anchors, new: Anchors, at: Place) -> Expected:
    """The place on the new page that corresponds to ``at`` on the old one."""
    shared = [(old[k], new[k]) for k in old.keys() & new.keys() if old[k][0] == at[0]]
    if not shared:
        return Expected(at, 0.0)
    before = np.array([a for a, _ in shared], dtype=np.float64)
    after = np.array([b for _, b in shared], dtype=np.float64)
    far = np.abs(before[:, 1] - at[1]) / _ACROSS + np.abs(before[:, 2] - at[2]) / _DOWN
    weights = np.exp(-far) + 1e-9
    pages = np.unique(after[:, 0])
    page = max(pages, key=lambda p: float(weights[after[:, 0] == p].sum()))
    same = after[:, 0] == page
    shift, weights = (after - before)[same], weights[same]
    aside, down = _median(shift[:, 1], weights), _median(shift[:, 2], weights)
    place = (int(page), at[1] + aside, at[2] + down, at[3] + aside)
    return Expected(place, float(weights.sum()))


def closeness(places: F64, expected: Expected) -> F64:
    """(options,) 1 at the expected place, near 0 one row or column away.

    ``places`` holds page, left, top, right. Amounts end where the last one ended, words begin
    there.
    """
    page, left, top, right = expected.place
    aside = np.minimum(np.abs(places[:, 1] - left), np.abs(places[:, 3] - right))
    away = aside / _ASIDE + np.abs(places[:, 2] - top) / _ROW
    return np.asarray(np.exp(-away) * (places[:, 0] == page), dtype=np.float64)
