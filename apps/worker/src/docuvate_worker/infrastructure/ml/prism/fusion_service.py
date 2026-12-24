# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Schema-field extraction with the fusion path, in the same result shape as the other paths."""

from __future__ import annotations

import time
from collections.abc import Sequence
from typing import cast

import numpy as np
import numpy.typing as npt

from docuvate_worker.infrastructure.ml.schema_fields.blocks import BlockLike
from docuvate_worker.infrastructure.ml.schema_fields.features import FieldDef

from .artifact import PrismArtifact
from .encoder import encoder_for
from .fusion import Confirmed, FusionModel, Page, Vectors, dense, describe, eligible, pair_features
from .options import MAX_OPTIONS, Option, options_from_blocks, plain
from .service import (
    MAX_EXAMPLES,
    TOP_K,
    Decision,
    Encoder,
    Example,
    PrismResult,
    PrismRun,
    Ranked,
    overlap,
)
from .units import SourceUnit, unit_id


class _Embedded:
    """E5 vectors of the texts one document needs, made in one go."""

    def __init__(self, encode: Encoder, texts: list[str], prefix: str) -> None:
        self.index = {t: i for i, t in enumerate(dict.fromkeys(texts))}
        self.vectors = encode([f"{prefix}: {t or '-'}" for t in self.index]).astype(np.float32)

    def __call__(self, texts: list[str]) -> npt.NDArray[np.float32]:
        return self.vectors[[self.index[t] for t in texts]]


def _unit(option: Option) -> SourceUnit:
    kind = option.kind if option.kind in ("date", "currency") else "text"
    name = unit_id(option.text, option.page, option.box)
    return SourceUnit(name, option.text, option.page, option.box, kind)


def confirmed_values(examples: Sequence[Example]) -> dict[str, list[Confirmed]]:
    """The option each confirmed value was taken from. An example that is gone is skipped."""
    out: dict[str, list[Confirmed]] = {}
    pages: dict[int, list[Option]] = {}
    for item in examples:
        if len(out.get(item.field_key, [])) >= MAX_EXAMPLES:
            continue
        # Many confirmed fields share one document; its blocks are read once.
        if id(item.blocks) not in pages:
            pages[id(item.blocks)] = options_from_blocks(item.blocks)
        options = pages[id(item.blocks)]
        want = plain(item.value)
        best = max(
            (
                (overlap(o.box, item.box), -i, o)
                for i, o in enumerate(options)
                if o.page == item.page and plain(o.text) == want
            ),
            default=None,
        )
        if best is not None and best[0] > 0:
            o = best[2]
            out.setdefault(item.field_key, []).append(
                Confirmed(o.left, o.above, o.text, o.kind, (o.box[0], o.box[1]))
            )
    return out


def _embedding(page: Page, encode: Encoder) -> _Embedded:
    texts = [*page.lefts, *page.aboves, *(o.text for o in page.options)]
    return _Embedded(encode, texts, "passage")


def _posterior(
    model: FusionModel,
    page: Page,
    spec: FieldDef,
    rows: npt.NDArray[np.intp],
    confirmed: Sequence[Confirmed],
    passages: _Embedded | None,
    encode: Encoder,
) -> npt.NDArray[np.float32]:
    label, about = spec.label.strip(), spec.description.strip()
    plain = f"{label} {about}".strip()
    features, null = pair_features(page, plain, spec.field_type, confirmed, rows)
    matches = []
    for view in model.views:
        if view == "e5" and passages is not None:
            query = encode([f"query: {label}: {about}" if about else f"query: {label}"])[0]
            sides: tuple[Vectors, Vectors, Vectors] = (
                passages([page.lefts[i] for i in rows]),
                passages([page.aboves[i] for i in rows]),
                passages([page.options[i].text for i in rows]),
            )
            matches.append(model.matches(view, query.astype(np.float32), *sides))
        else:
            sides = (
                page.left_grams.take(rows),
                page.above_grams.take(rows),
                page.value_grams.take(rows),
            )
            matches.append(model.matches(view, dense([plain])[0], *sides))
    return model.posterior(features, matches, null)


def run_fusion(
    blocks: Sequence[BlockLike],
    fields: Sequence[FieldDef],
    artifact: PrismArtifact,
    *,
    examples: Sequence[Example] = (),
    encode: Encoder | None = None,
) -> PrismRun:
    started = time.perf_counter()
    model = artifact.fusion
    if model is None:
        raise ValueError("artifact has no fusion path")
    options = options_from_blocks(blocks)
    diagnostics: dict[str, float] = {"units": len(options)}
    if not options or len(options) > MAX_OPTIONS:
        reason = "no_source_units" if not options else "resource_limit"
        return PrismRun([PrismResult(f.key, "none", reason) for f in fields], diagnostics)
    page = describe(options)
    encode = encode or encoder_for(False)
    passages = _embedding(page, encode) if "e5" in model.views else None
    known = confirmed_values(examples)
    results = []
    for spec in fields:
        shown = known.get(spec.key, [])
        rows = np.flatnonzero(eligible(options, spec.field_type))
        if not len(rows):
            results.append(PrismResult(spec.key, "none", "no_option_of_this_type"))
            continue
        posterior = _posterior(model, page, spec, rows, shown, passages, encode)
        order = np.argsort(-posterior[:-1], kind="stable")[:TOP_K]
        top = [Ranked(_unit(options[rows[i]]), float(posterior[i]), "fusion") for i in order]
        confidence = model.calibrate(float(posterior[order[0]]))
        decision: Decision = "none"
        if posterior[-1] < posterior[order[0]]:
            decision = cast("Decision", model.decide(spec.label, confidence, len(shown)))
        found = decision != "none"
        results.append(
            PrismResult(
                key=spec.key,
                decision=decision,
                reason="fusion_path" if found else "null_or_low_confidence",
                best=top[0] if found else None,
                confidence=confidence if found else 0.0,
                candidates=top,
                examples_used=len(shown),
            )
        )
    diagnostics["durationMs"] = round((time.perf_counter() - started) * 1000, 1)
    return PrismRun(results, diagnostics)
