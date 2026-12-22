# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Two independent ranking paths over the same source units, plus user-confirmed examples.

``direct``  : p(v | q, D) from query/value evidence (SCLB features, listwise with NULL).
``relation``: p(v | q, D) = sum_a p(a | q, D) p(v | a, D): the anchor comes from semantics alone,
the value from relative geometry alone. No annotation or anchor presence is used at inference.
Pure functions over injected weights and vectors; no I/O.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import numpy.typing as npt

from .artifact import PathModel
from .features import (
    CHUNK,
    DIRECT_FEATURES,
    GEOMETRY_COLUMNS,
    Array,
    DirectContext,
    direct_features,
    layout_context,
    relation_rows,
    softmax,
    zscore,
)

#: Up to this many units every unit acts as anchor (identical to the dense reference).
DENSE_ANCHORS = 512
TOP_ANCHORS = 256


def direct_posterior(ctx: DirectContext, query: Array, model: PathModel) -> Array:
    """(n + 1,) probabilities; the last entry is NULL (the value is not in the document)."""
    n = len(ctx.s)
    raw = direct_features(ctx, query)
    f = np.clip((raw - model.mean) / model.std, -10, 10)
    known = np.zeros(n, dtype=bool)
    for page in ctx.geometry:
        known[page.index] = True
    f[np.ix_(~known, np.array(GEOMETRY_COLUMNS))] = 0
    logits = np.append(f @ model.weights[: len(DIRECT_FEATURES)], model.weights[-1])
    return softmax(logits)


def relation_posterior(
    ctx: DirectContext, query: Array, model: PathModel, *, dense_limit: int = DENSE_ANCHORS
) -> tuple[Array, int]:
    """(n + 1,) probabilities and the number of anchors used; NULL is last.

    Units on pages without geometry take no part; if no page has geometry, all mass is NULL.
    """
    n = len(ctx.s)
    out = np.zeros(n + 1, dtype=np.float64)
    anchor_p = softmax(2 * zscore(ctx.s @ query))
    usable = np.zeros(n, dtype=bool)
    for page in ctx.geometry:
        usable[page.index] = True
    if not usable.any():
        out[-1] = 1.0
        return out, 0
    anchor_p = np.where(usable, anchor_p, 0.0)
    if n > dense_limit:
        keep = np.argsort(-anchor_p, kind="stable")[:TOP_ANCHORS]
        mask = np.zeros(n, dtype=bool)
        mask[keep] = True
        anchor_p = np.where(mask, anchor_p, 0.0)
    anchor_p /= anchor_p.sum()

    used = 0
    for page in ctx.geometry:
        local = np.flatnonzero(anchor_p[page.index] > 0)
        used += len(local)
        for start in range(0, len(local), CHUNK // 4):
            anchors: npt.NDArray[np.int64] = local[start : start + CHUNK // 4]
            g = relation_rows(page, anchors)
            scores = np.clip((g - model.mean) / model.std, -10, 10) @ model.weights[:-1]
            scores[np.arange(len(anchors)), anchors] = -np.inf
            scores = np.column_stack([scores, np.full(len(anchors), model.weights[-1])])
            posterior = softmax(scores)
            weighted = anchor_p[page.index[anchors]] @ posterior
            out[page.index] += weighted[:-1]
            out[-1] += weighted[-1]
    return out, used


@dataclass(frozen=True)
class ExampleViews:
    """S and L vectors of one user-confirmed value in another document."""

    s: Array
    layout: Array


def example_similarity(ctx: DirectContext, examples: list[ExampleViews]) -> Array:
    """Max over examples of the same-example mean of S and L cosine (R025 base+SL)."""
    layout = layout_context(ctx.s, ctx.geometry)
    sem = ctx.s @ np.stack([e.s for e in examples]).T
    geo = layout @ np.stack([e.layout for e in examples]).T
    return np.asarray(((sem + geo) / 2).max(1))


def fuse_examples(posterior: Array, similarity: Array) -> Array:
    """Rank-only fusion of the zero-shot direct ranker with example similarity."""
    logits = np.log(np.maximum(posterior[:-1], 1e-30))
    return zscore(logits) + zscore(similarity)


def ranked(scores: Array, eligible: npt.NDArray[np.bool_], ids: list[str], top: int) -> list[int]:
    """Best eligible unit indices; ties are broken by unit id, independent of input order."""
    index: list[int] = [int(i) for i in np.flatnonzero(eligible)]
    order = sorted(index, key=lambda i: (-float(scores[i]), ids[i]))
    return order[:top]
