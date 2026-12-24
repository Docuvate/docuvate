# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Decide all fields of a document together: one printed value should not answer two fields.

Each field takes at most one place on the page and each place serves at most one field. The
probabilities of such a partial matching are approximated by belief propagation (the Bethe
approximation), which costs a few matrix products. A field that clearly owns a value pushes the
others away from it, so net amount and total no longer both point at the same number.
"""

from __future__ import annotations

from collections.abc import Sequence

import numpy as np
import numpy.typing as npt

from .fusion import Logits

F64 = npt.NDArray[np.float64]
_ROUNDS = 8
_MAX_LOGIT = 30.0


def match_fields(
    logits: Sequence[Logits],
    rows: Sequence[npt.NDArray[np.intp]],
    places: int,
    rivals: npt.NDArray[np.bool_],
) -> list[F64]:
    """Logits after the fields have competed, in the shape they came in.

    ``logits[f]`` belongs to the places ``rows[f]`` and is relative to "not in the document" (0).
    ``rivals[f, g]`` is False for fields that may share a value, such as two names for one thing.
    """
    n = len(logits)
    if n < 2:  # noqa: PLR2004 - nothing to compete with
        return [np.asarray(s, dtype=np.float64) for s in logits]
    weight = np.zeros((n, places))
    for f, (s, r) in enumerate(zip(logits, rows, strict=True)):
        weight[f, r] = np.exp(np.minimum(np.asarray(s, dtype=np.float64), _MAX_LOGIT))
    compete = (rivals & ~np.eye(n, dtype=bool)).astype(np.float64)
    free = np.ones_like(weight)
    for _ in range(_ROUNDS):
        wanted = weight * free
        # How much a field claims a place, without what that place told it before.
        claim = weight / (1 + wanted.sum(1, keepdims=True) - wanted)
        free = 0.5 * free + 0.5 / (1 + compete @ claim)

    return [np.asarray(s, dtype=np.float64) + np.log(free[f, r])
            for f, (s, r) in enumerate(zip(logits, rows, strict=True))]  # fmt: skip
