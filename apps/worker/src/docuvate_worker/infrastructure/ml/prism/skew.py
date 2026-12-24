# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Pages that were scanned or photographed at a slant, laid straight before they are read.

As in tomography: seen from the right angle, words fall into few dense rows. The page is sheared
by that angle, so a caption and its value stand on one line again. ``Tilt.back`` gives positions as
they are on the original page.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass, field

import numpy as np
import numpy.typing as npt

from docuvate_worker.infrastructure.ml.schema_fields.blocks import BlockLike

Box = tuple[float, float, float, float]
F64 = npt.NDArray[np.float64]
#: From this many blocks on, up to this slope, if rows get this much denser.
_FEWEST = 8
_MAX_SLOPE = 0.09
_STEPS = 61
_DENSER = 1.2
#: Steps per word height in which levels are counted.
_BINS = 16


@dataclass
class Level:
    """A block on the straightened page."""

    page: int
    x: float
    y: float
    width: float
    height: float
    text: str


@dataclass(frozen=True)
class Tilt:
    """Slope of each slanted page, by its zero-based number."""

    slopes: dict[int, float] = field(default_factory=dict)

    def level(self, blocks: Sequence[BlockLike]) -> Sequence[BlockLike]:
        if not self.slopes:
            return blocks
        return [
            Level(
                b.page, b.x, b.y - self._drop(b.page - 1, b.x, b.width), b.width, b.height, b.text
            )
            for b in blocks
        ]

    def there(self, page: int, box: Box) -> Box:
        """A box of the original page, on the straightened one."""
        return self._moved(page, box, -1)

    def back(self, page: int, box: Box) -> Box:
        """A box of the straightened page, on the original one."""
        return self._moved(page, box, 1)

    def _drop(self, page: int, x: float, width: float) -> float:
        return self.slopes.get(page, 0.0) * (x + width / 2 - 0.5)

    def _moved(self, page: int, box: Box, sign: int) -> Box:
        if page not in self.slopes:
            return box
        x0, y0, x1, y1 = box
        drop = sign * self._drop(page, x0, x1 - x0)
        return x0, y0 + drop, x1, y1 + drop


def tilt_of(blocks: Sequence[BlockLike]) -> Tilt:
    by_page: dict[int, list[BlockLike]] = {}
    for b in blocks:
        if b.text.strip():
            by_page.setdefault(max(0, b.page - 1), []).append(b)
    found = {page: _slope(mine) for page, mine in by_page.items() if len(mine) >= _FEWEST}
    return Tilt({page: slope for page, slope in found.items() if slope})


def _slope(blocks: list[BlockLike]) -> float:
    x = np.array([b.x + b.width / 2 - 0.5 for b in blocks])
    y = np.array([b.y + b.height / 2 for b in blocks])
    height = float(np.median([b.height for b in blocks]))
    if height <= 0:
        return 0.0
    # How many words share a level, smoothed: the sum over all pairs, taken from a histogram.
    fine = _BINS / height
    reach = np.arange(-4 * _BINS, 4 * _BINS + 1) / (0.25 * _BINS)
    kernel = np.exp(-0.5 * reach**2)

    def density(slope: float) -> float:
        level = (y - slope * x) * fine
        counts = np.bincount(np.round(level - level.min()).astype(np.intp)).astype(np.float64)
        return float(counts @ np.convolve(counts, kernel)[len(reach) // 2 :][: len(counts)])

    def densest(slopes: F64) -> tuple[float, float]:
        got = [density(s) for s in slopes]
        best = int(np.argmax(got))
        return float(slopes[best]), got[best]

    step = 2 * _MAX_SLOPE / (_STEPS - 1)
    slope, _ = densest(np.linspace(-_MAX_SLOPE, _MAX_SLOPE, _STEPS))
    slope, dense = densest(np.linspace(slope - step, slope + step, 9))
    return slope if dense >= _DENSER * density(0.0) else 0.0
