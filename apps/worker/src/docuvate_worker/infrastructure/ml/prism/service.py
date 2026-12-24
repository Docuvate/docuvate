# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Schema-field extraction with Prism: ranked source units, separate path evidence, decision."""

from __future__ import annotations

import time
from collections.abc import Callable, Sequence
from dataclasses import dataclass, field
from typing import Literal

import numpy as np
import numpy.typing as npt

from docuvate_worker.infrastructure.ml.schema_fields.blocks import BlockLike
from docuvate_worker.infrastructure.ml.schema_fields.features import FieldDef

from .artifact import FIXTURE_ENCODER_ID, PrismArtifact
from .encoder import encoder_for
from .features import Array, DirectContext, direct_context, layout_context, page_geometry
from .ranker import (
    ExampleViews,
    direct_posterior,
    example_similarity,
    fuse_examples,
    ranked,
    relation_posterior,
)
from .units import MAX_UNITS_PER_DOCUMENT, SourceUnit, type_compatible, units_from_blocks

Mode = Literal["direct", "relation", "dual", "fusion"]
Decision = Literal["accept", "review", "none"]
TOP_K = 5
MAX_EXAMPLES = 50
Encoder = Callable[[list[str]], Array]


@dataclass(frozen=True)
class Example:
    """A value a person confirmed, with the box they confirmed it at."""

    field_key: str
    value: str
    blocks: list[BlockLike]
    #: Zero-based page and page-relative box of the confirmed evidence.
    page: int
    box: tuple[float, float, float, float]
    pages: dict[int, tuple[float, float]] = field(default_factory=dict)


@dataclass(frozen=True)
class Ranked:
    unit: SourceUnit
    score: float
    path: str


@dataclass
class PrismResult:
    key: str
    decision: Decision
    reason: str
    best: Ranked | None = None
    confidence: float = 0.0
    candidates: list[Ranked] = field(default_factory=list)
    examples_used: int = 0


@dataclass
class PrismRun:
    results: list[PrismResult]
    diagnostics: dict[str, float]


def _query_text(spec: FieldDef) -> str:
    return f"{spec.label}: {spec.description}" if spec.description.strip() else spec.label


def _arrays(units: list[SourceUnit]) -> tuple[npt.NDArray[np.int64], Array]:
    pages = np.array([u.page for u in units], dtype=np.int64)
    boxes = np.array([u.box for u in units], dtype=np.float64)
    return pages, boxes


def _context(
    units: list[SourceUnit], sizes: dict[int, tuple[float, float]], encode: Encoder
) -> DirectContext:
    vectors = encode([f"passage: {u.text}" for u in units])
    pages, boxes = _arrays(units)
    return direct_context(vectors, page_geometry(pages, boxes, sizes))


def overlap(a: tuple[float, float, float, float], b: tuple[float, float, float, float]) -> float:
    w = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    h = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = w * h
    union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / union if union > 0 else 0.0


def example_views(examples: Sequence[Example], encode: Encoder) -> dict[str, list[ExampleViews]]:
    """S and L vectors of each confirmed unit. An example whose evidence is gone is skipped."""
    out: dict[str, list[ExampleViews]] = {}
    seen: set[tuple[str, str, int, tuple[float, ...]]] = set()
    for item in examples:
        key = (item.field_key, item.value, item.page, tuple(round(v, 4) for v in item.box))
        if key in seen or len(out.get(item.field_key, [])) >= MAX_EXAMPLES:
            continue
        seen.add(key)
        units = units_from_blocks(item.blocks)
        if not units or len(units) > MAX_UNITS_PER_DOCUMENT:
            continue
        want = "".join(item.value.split()).casefold()
        # The stored box says where; the stored value must still be what is written there.
        matches = [
            (overlap(u.box, item.box), i)
            for i, u in enumerate(units)
            if u.page == item.page and "".join(u.text.split()).casefold() == want
        ]
        best = max(matches, default=(0.0, -1))
        if best[0] <= 0:
            continue
        ctx = _context(units, item.pages, encode)
        layout = layout_context(ctx.s, ctx.geometry)
        out.setdefault(item.field_key, []).append(ExampleViews(ctx.s[best[1]], layout[best[1]]))
    return out


def run_prism(
    blocks: list[BlockLike],
    fields: list[FieldDef],
    artifact: PrismArtifact,
    mode: Mode,
    *,
    pages: dict[int, tuple[float, float]],
    examples: Sequence[Example] = (),
    encode: Encoder | None = None,
) -> PrismRun:
    if mode == "fusion":
        from .fusion_service import run_fusion  # noqa: PLC0415 - circular

        return run_fusion(blocks, fields, artifact, examples=examples, encode=encode)
    started = time.perf_counter()
    needed = ["direct", "relation"] if mode == "dual" else [mode]
    missing = [p for p in needed if p not in artifact.paths]
    if missing:
        raise ValueError(f"artifact has no {missing[0]} path")
    units = units_from_blocks(blocks)
    diagnostics: dict[str, float] = {
        "units": len(units),
        "pagesWithoutGeometry": len({u.page for u in units} - set(pages)),
        "anchors": 0,
    }
    if not units or len(units) > MAX_UNITS_PER_DOCUMENT:
        reason = "no_source_units" if not units else "resource_limit"
        return PrismRun([PrismResult(f.key, "none", reason) for f in fields], diagnostics)

    encode = encode or encoder_for(artifact.encoder_id == FIXTURE_ENCODER_ID)
    ctx = _context(units, pages, encode)
    queries = encode([f"query: {_query_text(f)}" for f in fields])
    views = example_views(examples, encode)
    ids = [u.unit_id for u in units]
    results: list[PrismResult] = []
    for spec, query in zip(fields, queries, strict=True):
        eligible = np.array([type_compatible(u, spec.field_type) for u in units])
        lists: dict[str, list[Ranked]] = {}
        choice: list[tuple[float, str, Decision, Ranked | None]] = []
        for path in needed:
            model = artifact.paths[path]
            if path == "relation":
                posterior, anchors = relation_posterior(ctx, query, model)
                diagnostics["anchors"] = max(diagnostics["anchors"], anchors)
            else:
                posterior = direct_posterior(ctx, query, model)
            top = ranked(posterior[:-1], eligible, ids, TOP_K)
            lists[path] = [Ranked(units[i], float(posterior[i]), path) for i in top]
            if not top:
                choice.append((0.0, path, "none", None))
                continue
            confidence = model.calibrate(float(posterior[top[0]]))
            if posterior[-1] >= posterior[top[0]]:
                decision: Decision = "none"
            elif model.accept is not None and confidence >= model.accept:
                decision = "accept"
            elif confidence >= model.review:
                decision = "review"
            else:
                decision = "none"
            choice.append((confidence, path, decision, lists[path][0]))

        few_shot = views.get(spec.key, [])
        result = _decide(spec.key, choice)
        if few_shot and "direct" in needed:
            # Examples change the ranking only; no calibrated acceptance exists for them.
            model = artifact.paths["direct"]
            fused = fuse_examples(
                direct_posterior(ctx, query, model), example_similarity(ctx, few_shot)
            )
            top = ranked(fused, eligible, ids, TOP_K)
            lists["examples"] = [Ranked(units[i], float(fused[i]), "examples") for i in top]
            if top:
                result = PrismResult(spec.key, "review", "examples_rank_only", lists["examples"][0])
        result.examples_used = len(few_shot)
        result.candidates = _union(lists)
        results.append(result)
    diagnostics["durationMs"] = round((time.perf_counter() - started) * 1000, 1)
    return PrismRun(results, diagnostics)


def _decide(key: str, choice: list[tuple[float, str, Decision, Ranked | None]]) -> PrismResult:
    """Combine path decisions. Two confident paths that disagree are a conflict, not an accept."""
    proposals = [c for c in choice if c[3] is not None and c[2] != "none"]
    if not proposals:
        return PrismResult(key, "none", "null_or_low_confidence")
    confidence, path, decision, best = max(proposals, key=lambda c: (c[2] == "accept", c[0]))
    accepted = {c[3].unit.text for c in proposals if c[2] == "accept" and c[3] is not None}
    if len(accepted) > 1:
        return PrismResult(key, "review", "paths_conflict", best, confidence)
    return PrismResult(key, decision, f"{path}_path", best, confidence)


def _union(lists: dict[str, list[Ranked]]) -> list[Ranked]:
    """Each path's candidates, interleaved and without repeats; scores stay path-specific."""
    out: list[Ranked] = []
    seen: set[str] = set()
    for rank in range(TOP_K):
        for items in lists.values():
            if rank < len(items) and items[rank].unit.unit_id not in seen:
                seen.add(items[rank].unit.unit_id)
                out.append(items[rank])
    return out[: TOP_K * 2]
