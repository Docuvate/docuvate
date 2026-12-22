# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Numeric views of a document: direct SCLB features, relation pair features, support views.

Ports the reference semantics of research runs R024b (direct), R025 (support) and R026 (relation).
Similarities and distances are computed in row chunks, so memory grows with units, not with pairs,
while results stay identical to the dense reference. Geometry is per page and purely relative.
"""

from __future__ import annotations

from collections.abc import Iterator
from dataclasses import dataclass

import numpy as np
import numpy.typing as npt

Array = npt.NDArray[np.float64]

CHUNK = 256
DIRECT_FEATURES: tuple[str, ...] = (
    "cos",
    "cos_z",
    "cos_gap",
    "local_cos",
    "local_cos_z",
    "semantic_coherence",
    "document_coherence",
    "document_query",
    "document_query_x_cos",
    "log_width",
    "log_height",
    "local_nearest",
    "density",
    "row_density",
    "col_density",
    "anchor_max_product",
    "anchor_mass",
    "anchor_row_mass",
    "anchor_col_mass",
    "anchor_dx",
    "anchor_dy",
    "anchor_near_cos",
    "anchor_near_z",
)
#: Columns that need geometry; they are neutral (mean-imputed) on a page without a known size.
GEOMETRY_COLUMNS = tuple(range(9, len(DIRECT_FEATURES)))
RELATION_FEATURES: tuple[str, ...] = (
    "dx",
    "dy",
    "abs_dx",
    "abs_dy",
    "log_distance",
    "near_1",
    "near_4",
    "near_12",
    "overlap_x",
    "overlap_y",
    "log_width_ratio",
    "log_height_ratio",
)


def unit_norm(x: Array) -> Array:
    return np.asarray(x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-8))


def zscore(x: Array) -> Array:
    return np.asarray((x - x.mean()) / max(float(x.std()), 1e-3))


def softmax(x: Array) -> Array:
    e = np.exp(x - x.max(axis=-1, keepdims=True))
    return np.asarray(e / e.sum(axis=-1, keepdims=True))


def _chunks(n: int) -> Iterator[slice]:
    for start in range(0, n, CHUNK):
        yield slice(start, min(start + CHUNK, n))


@dataclass(frozen=True)
class PageGeometry:
    """Unit indices of one page with their boxes in physical units."""

    index: npt.NDArray[np.int64]
    boxes: Array
    centres: Array
    sizes: Array
    median_height: float

    def offsets(self, rows: slice) -> tuple[Array, Array]:
        """Centre differences (row unit -> every unit) in median box heights, and distances."""
        delta = (self.centres[None, :, :] - self.centres[rows][:, None, :]) / self.median_height
        return delta, np.linalg.norm(delta, axis=2)

    def overlap(self, rows: slice) -> Array:
        lo = np.maximum(self.boxes[rows][:, None, :2], self.boxes[None, :, :2])
        hi = np.minimum(self.boxes[rows][:, None, 2:], self.boxes[None, :, 2:])
        smaller = np.minimum(self.sizes[rows][:, None, :], self.sizes[None, :, :])
        return np.asarray(np.maximum(0, hi - lo) / np.maximum(smaller, 1.0))


def page_geometry(
    pages: npt.NDArray[np.int64], boxes: Array, sizes: dict[int, tuple[float, float]]
) -> list[PageGeometry]:
    """One entry per page with a known size. ``boxes`` are page-relative."""
    out: list[PageGeometry] = []
    for page in sorted({int(p) for p in pages}):
        if page not in sizes:
            continue
        index = np.flatnonzero(pages == page)
        width, height = sizes[page]
        scaled = boxes[index] * np.array([width, height, width, height], dtype=np.float64)
        # One thousandth of the page is the smallest box side, as one pixel was in the reference.
        floor = max(width, height) / 1000.0
        wh = np.maximum(scaled[:, 2:] - scaled[:, :2], floor)
        out.append(
            PageGeometry(
                index=index,
                boxes=scaled,
                centres=(scaled[:, :2] + scaled[:, 2:]) / 2,
                sizes=wh,
                median_height=max(float(np.median(wh[:, 1])), floor),
            )
        )
    return out


def semantic_context(s: Array) -> Array:
    """Normalized mean of each unit's four most similar other units (C view)."""
    n = len(s)
    out = np.zeros_like(s)
    if n <= 1:
        return out
    k = min(4, n - 1)
    for rows in _chunks(n):
        sim = s[rows] @ s.T
        sim[np.arange(rows.stop - rows.start), np.arange(rows.start, rows.stop)] = -np.inf
        idx = np.argsort(-sim, axis=1, kind="stable")[:, :k]
        out[rows] = unit_norm(s[idx].mean(1))
    return out


def layout_context(s: Array, geometry: list[PageGeometry]) -> Array:
    """Distance-weighted mean of the vectors of up to four spatial neighbours (L view)."""
    out = np.zeros_like(s)
    for page in geometry:
        n = len(page.index)
        if n <= 1:
            continue
        k = min(4, n - 1)
        for rows in _chunks(n):
            _, dist = page.offsets(rows)
            dist[np.arange(rows.stop - rows.start), np.arange(rows.start, rows.stop)] = np.inf
            nn = np.argsort(dist, axis=1, kind="stable")[:, :k]
            near = np.take_along_axis(dist, nn, axis=1)
            weight = np.exp(-((near - near[:, [0]]) / 4))
            weight /= weight.sum(1, keepdims=True)
            vectors = s[page.index][nn]
            out[page.index[rows]] = unit_norm((vectors * weight[:, :, None]).sum(1))
    return out


@dataclass(frozen=True)
class DirectContext:
    """Query-independent parts of the direct features (computed once per document)."""

    s: Array
    context: Array
    coherence: Array
    document: Array
    document_coherence: Array
    geometry: list[PageGeometry]


def direct_context(s: Array, geometry: list[PageGeometry]) -> DirectContext:
    context = semantic_context(s)
    document = unit_norm(s.mean(0))
    return DirectContext(s, context, (context * s).sum(1), document, s @ document, geometry)


def direct_features(ctx: DirectContext, query: Array) -> Array:
    """(n, len(DIRECT_FEATURES)) for one schema query."""
    n = len(ctx.s)
    sim = ctx.s @ query
    zs = zscore(sim)
    loc = ctx.context @ query
    dq = float(ctx.document @ query)
    out = np.zeros((n, len(DIRECT_FEATURES)), dtype=np.float64)
    out[:, 0:3] = np.column_stack([sim, zs, sim - sim.max()])
    out[:, 3:9] = np.column_stack(
        [loc, zscore(loc), ctx.coherence, ctx.document_coherence, np.full(n, dq), dq * sim]
    )
    probs = softmax(zs)
    activation = 1.0 / (1.0 + np.exp(-zs))
    for page in ctx.geometry:
        m = len(page.index)
        wh = page.sizes / page.median_height
        p, a, sp, zp = probs[page.index], activation[page.index], sim[page.index], zs[page.index]
        for rows in _chunks(m):
            r = rows.stop - rows.start
            diag = (np.arange(r), np.arange(rows.start, rows.stop))
            delta, dist = page.offsets(rows)
            near = np.exp(-dist / 4)
            near[diag] = 0
            overlap = page.overlap(rows)
            row = near * overlap[:, :, 1]
            col = near * overlap[:, :, 0]
            if m > 1:
                others = dist.copy()
                others[diag] = np.inf
                nearest = others.min(1)
            else:
                nearest = np.full(r, 40.0)
            weighted = near * p[None, :]
            mass = weighted.sum(1)
            normw = weighted / np.maximum(mass[:, None], 1e-8)
            out[page.index[rows], 9:] = np.column_stack(
                [
                    np.log1p(wh[rows, 0]),
                    np.log1p(wh[rows, 1]),
                    np.log1p(nearest),
                    np.log1p(near.sum(1)),
                    np.log1p(row.sum(1)),
                    np.log1p(col.sum(1)),
                    (near * a[None, :]).max(1),
                    mass,
                    (row * p[None, :]).sum(1),
                    (col * p[None, :]).sum(1),
                    (normw * np.clip(delta[:, :, 0], -12, 12)).sum(1),
                    (normw * np.clip(delta[:, :, 1], -12, 12)).sum(1),
                    normw @ sp,
                    normw @ zp,
                ]
            )
    return out


def relation_rows(page: PageGeometry, anchors: npt.NDArray[np.int64]) -> Array:
    """(len(anchors), units on page, len(RELATION_FEATURES)); anchors are page-local indices."""
    delta = (page.centres[None, :, :] - page.centres[anchors][:, None, :]) / page.median_height
    dist = np.linalg.norm(delta, axis=2)
    lo = np.maximum(page.boxes[anchors][:, None, :2], page.boxes[None, :, :2])
    hi = np.minimum(page.boxes[anchors][:, None, 2:], page.boxes[None, :, 2:])
    smaller = np.minimum(page.sizes[anchors][:, None, :], page.sizes[None, :, :])
    overlap = np.maximum(0, hi - lo) / np.maximum(smaller, 1.0)
    ratio = np.log(page.sizes[None, :, :] / page.sizes[anchors][:, None, :])
    return np.concatenate(
        [
            np.clip(delta, -20, 20),
            np.clip(np.abs(delta), 0, 20),
            np.log1p(dist)[..., None],
            np.exp(-dist[..., None] / np.array([1.0, 4.0, 12.0])),
            overlap,
            np.clip(ratio, -5, 5),
        ],
        axis=2,
    )
