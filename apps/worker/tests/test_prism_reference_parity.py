# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Production Prism math against outputs of the R024b/R025/R026 reference functions.

The golden file was produced by running those functions on synthetic pages (no research data).
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pytest

from docuvate_worker.infrastructure.ml.prism import features, ranker
from docuvate_worker.infrastructure.ml.prism.artifact import PathModel

GOLDEN = json.loads(
    (Path(__file__).parent / "fixtures" / "prism" / "reference_golden.json").read_text()
)
CASES = GOLDEN["cases"]


def _context(case: dict) -> features.DirectContext:
    s = np.asarray(case["s"], dtype=np.float64)
    boxes = np.asarray(case["boxes"], dtype=np.float64) / 1000.0
    pages = np.zeros(len(s), dtype=np.int64)
    geometry = features.page_geometry(pages, boxes, {0: (1000.0, 1000.0)})
    return features.direct_context(s, geometry)


def _model(data: dict) -> PathModel:
    return PathModel(
        mean=np.asarray(data["mean"]),
        std=np.asarray(data["std"]),
        weights=np.asarray(data["weights"]),
        calib_a=1,
        calib_b=0,
        accept=None,
        review=0,
    )


@pytest.mark.parametrize("case", CASES, ids=lambda c: f"n{c['n']}")
def test_direct_features_and_views_match_reference(case: dict) -> None:
    ctx = _context(case)
    for query, expected in zip(case["queries"], case["direct"], strict=True):
        got = features.direct_features(ctx, np.asarray(query))
        np.testing.assert_allclose(got, np.asarray(expected), atol=2e-4)
    if case["n"] > 1:
        np.testing.assert_allclose(ctx.context, case["context"], atol=1e-5)
        layout = features.layout_context(ctx.s, ctx.geometry)
        np.testing.assert_allclose(layout, case["layout"], atol=1e-5)


@pytest.mark.parametrize("case", CASES, ids=lambda c: f"n{c['n']}")
def test_relation_posterior_matches_dense_reference(case: dict) -> None:
    ctx = _context(case)
    model = _model(case["relation_model"])
    for query, expected in zip(case["queries"], case["relation"], strict=True):
        got, anchors = ranker.relation_posterior(ctx, np.asarray(query), model)
        assert anchors == case["n"]
        np.testing.assert_allclose(got, np.asarray(expected), atol=2e-4)


def test_chunked_computation_is_identical_to_one_block(monkeypatch: pytest.MonkeyPatch) -> None:
    case = CASES[-1]
    query = np.asarray(case["queries"][0])
    whole = features.direct_features(_context(case), query)
    monkeypatch.setattr(features, "CHUNK", 5)
    monkeypatch.setattr(ranker, "CHUNK", 8)
    np.testing.assert_allclose(features.direct_features(_context(case), query), whole, atol=1e-12)
    ctx = _context(case)
    dense, _ = ranker.relation_posterior(ctx, query, _model(case["relation_model"]))
    np.testing.assert_allclose(dense, case["relation"][0], atol=2e-4)
