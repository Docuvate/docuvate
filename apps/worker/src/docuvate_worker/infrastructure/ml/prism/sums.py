# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Amounts that belong together: three fields of which two add up to the third.

Each field alone may take any amount that looks right. Together, net 84.79, tax 508.76 and total
423.97 cannot be. How likely three fields are to add up is learned from their names; nothing here
knows a name. The arithmetic then weighs every combination of their likeliest amounts:

    P(a, b, c)  ~  P(a) P(b) P(c) * (1 - s + s * [a + b = c] / r)

where ``s`` is the learned chance that the fields add up and ``r`` the share of combinations that
add up by accident. A page where nothing adds up is decided as before.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from itertools import combinations

import numpy as np
import numpy.typing as npt

F64 = npt.NDArray[np.float64]

#: Likeliest amounts per field that are combined; more change nothing but the time.
_MOST = 30
#: From this chance on three fields are looked at together.
_WORTH = 0.2
_CENT = 0.0151
_TOGETHER = 3
#: No combination counts for more than this, however rare sums are on the page.
_RAREST = 1e-4


@dataclass(frozen=True)
class SumModel:
    """Linear in the learned vectors of the field names: one direction for totals, one for parts."""

    total: F64
    part: F64
    bias: float

    def chances(self, names: F64) -> F64:
        """(fields x fields x fields): the chance that the first is the sum of the other two."""
        t, p = names @ self.total, names @ self.part
        score = t[:, None, None] + p[None, :, None] + p[None, None, :] + self.bias
        return np.asarray(1 / (1 + np.exp(-np.clip(score, -30, 30))), dtype=np.float64)


def triples(chance: F64) -> list[tuple[int, int, int, float]]:
    """(total, part, part, chance), the surest first; a field takes part once."""
    n = len(chance)
    found = [
        (t, a, b, float(chance[t, a, b]))
        for t in range(n)
        for a, b in combinations([i for i in range(n) if i != t], 2)
        if chance[t, a, b] >= _WORTH
    ]
    out, used = [], set[int]()
    for t, a, b, c in sorted(found, key=lambda x: -x[3]):
        if not used & {t, a, b}:
            used |= {t, a, b}
            out.append((t, a, b, c))
    return out


def weigh(
    chances: Sequence[F64], amounts: Sequence[F64], rows: Sequence[npt.NDArray[np.intp]], s: float
) -> list[F64]:
    """Probabilities of total, part and part after the sum has been taken into account.

    ``chances`` end with "not in the document"; ``rows`` name the places, which no two fields share.
    """
    # Fields without an amount left to choose have nothing to add up.
    keep = [np.argsort(-p[:-1], kind="stable")[:_MOST] for p in chances]
    keep = [k[np.isfinite(v[k])] for k, v in zip(keep, amounts, strict=True)]
    if any(len(k) == 0 for k in keep):
        return [p.copy() for p in chances]
    t, a, b = (v[k] for v, k in zip(amounts, keep, strict=True))
    holds = np.abs(a[None, :, None] + b[None, None, :] - t[:, None, None]) <= _CENT
    pt, pa, pb = (r[k] for r, k in zip(rows, keep, strict=True))
    apart = (
        (pt[:, None, None] != pa[None, :, None])
        & (pt[:, None, None] != pb[None, None, :])
        & (pa[None, :, None] != pb[None, None, :])
    )
    holds &= apart
    if not holds.any():
        return [p.copy() for p in chances]
    rare = max(float(holds.sum()) / max(1, int(apart.sum())), _RAREST)
    each = [p[k] for p, k in zip(chances, keep, strict=True)]
    joint = each[0][:, None, None] * each[1][None, :, None] * each[2][None, None, :]
    # What the sum adds on top of deciding each field alone.
    extra = joint * (s * holds / rare - s)
    gain = [extra.sum((1, 2)), extra.sum((0, 2)), extra.sum((0, 1))]
    whole = 1 + float(extra.sum())
    out = []
    for p, k, g in zip(chances, keep, gain, strict=True):
        q = np.asarray(p, dtype=np.float64).copy()
        q[k] += g
        out.append(np.maximum(q, 0) / whole)
    return out


def add_up(
    model: SumModel,
    names: F64,
    chances: Sequence[F64],
    amounts: Sequence[F64],
    rows: Sequence[npt.NDArray[np.intp]],
) -> list[F64]:
    """Probabilities of all fields after every learned sum; ``names`` holds a learned vector each.

    ``amounts`` is NaN for options that are no amount, so other fields never take part.
    """
    out = [np.asarray(p, dtype=np.float64) for p in chances]
    money = [f for f, v in enumerate(amounts) if np.isfinite(v).any()]
    if len(money) < _TOGETHER:
        return out
    for t, a, b, s in triples(model.chances(names[money])):
        three = [money[i] for i in (t, a, b)]
        new = weigh(
            [out[f] for f in three], [amounts[f] for f in three], [rows[f] for f in three], s
        )
        for f, p in zip(three, new, strict=True):
            out[f] = p
    return out
