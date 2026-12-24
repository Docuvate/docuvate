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
from .fusion import (
    FEATURES,
    Confirmed,
    FusionModel,
    Logits,
    Page,
    Vectors,
    by_value,
    describe,
    eligible,
    pair_features,
    posterior,
)
from .matching import match_fields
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


def confirmed_values(
    examples: Sequence[Example], inner: bool = False
) -> dict[str, list[Confirmed]]:
    """The option each confirmed value was taken from. An example that is gone is skipped."""
    out: dict[str, list[Confirmed]] = {}
    pages: dict[int, list[Option]] = {}
    for item in examples:
        if len(out.get(item.field_key, [])) >= MAX_EXAMPLES:
            continue
        # Many confirmed fields share one document; its blocks are read once.
        if id(item.blocks) not in pages:
            pages[id(item.blocks)] = options_from_blocks(item.blocks, inner)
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
            out.setdefault(item.field_key, []).append(Confirmed.of(o))
    return out


def _embedding(page: Page, encode: Encoder) -> _Embedded:
    texts = [t for o in page.options for t in (o.text, o.right, o.head)] + page.lefts + page.aboves
    return _Embedded(encode, texts, "passage")


def _logits(
    model: FusionModel,
    page: Page,
    spec: FieldDef,
    rows: npt.NDArray[np.intp],
    confirmed: Sequence[Confirmed],
    passages: _Embedded | None,
    encode: Encoder,
) -> tuple[Logits, npt.NDArray[np.float32]]:
    """One value per option, and how well each option fits the confirmed examples."""
    label, about = spec.label.strip(), spec.description.strip()
    features, null = pair_features(page, label, spec.field_type, confirmed, rows, about)
    matches = []
    for view in model.views:
        if view == "e5" and passages is not None:
            query = encode([f"query: {label}: {about}" if about else f"query: {label}"])[0]
            near = [page.options[i] for i in rows]
            sides: dict[str, Vectors] = {
                "left": passages([page.lefts[i] for i in rows]),
                "above": passages([page.aboves[i] for i in rows]),
                "right": passages([o.right for o in near]),
                "head": passages([o.head for o in near]),
                "value": passages([o.text for o in near]),
            }
            matches.append(model.matches(view, query.astype(np.float32), sides))
        else:
            sides = {
                "left": page.left_grams.take(rows),
                "above": page.above_grams.take(rows),
                "right": page.right_grams.take(rows),
                "head": page.head_grams.take(rows),
                "value": page.value_grams.take(rows),
            }
            matches.append(model.matches(view, model.query(label, about), sides))
    return model.logits(features, matches, null), features[:, FEATURES.index("ex_agree")]


def _decide(
    model: FusionModel,
    spec: FieldDef,
    options: list[Option],
    rows: npt.NDArray[np.intp],
    logits: Logits,
    fits: npt.NDArray[np.float32],
    examples: int,
) -> PrismResult:
    chance = posterior(logits)
    order = np.argsort(-chance[:-1], kind="stable")
    if model.merged:
        texts = [plain(options[i].text) for i in rows]
        chance[:-1] = by_value(chance[:-1], texts)
        # One entry per value, at its likeliest place.
        seen: dict[str, int] = {}
        for i in order:
            seen.setdefault(texts[i], int(i))
        order = np.array(sorted(seen.values(), key=lambda i: -chance[i]), dtype=np.intp)
    order = order[:TOP_K]
    top = [Ranked(_unit(options[rows[i]]), float(chance[i]), "fusion") for i in order]
    confidence = model.calibrate(float(chance[order[0]]), examples, float(fits[order[0]]))
    decision: Decision = "none"
    if chance[-1] < chance[order[0]]:
        decision = cast("Decision", model.decide(spec.label, confidence, examples))
    found = decision != "none"
    return PrismResult(
        key=spec.key,
        decision=decision,
        reason="fusion_path" if found else "null_or_low_confidence",
        best=top[0] if found else None,
        confidence=confidence if found else 0.0,
        candidates=top,
        examples_used=examples,
    )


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
    options = options_from_blocks(blocks, model.reads_sentences)
    diagnostics: dict[str, float] = {"units": len(options)}
    if not options or len(options) > MAX_OPTIONS:
        reason = "no_source_units" if not options else "resource_limit"
        return PrismRun([PrismResult(f.key, "none", reason) for f in fields], diagnostics)
    page = describe(options)
    encode = encode or encoder_for(False)
    passages = _embedding(page, encode) if "e5" in model.views else None
    known = confirmed_values(examples, model.reads_sentences)
    asked = [np.flatnonzero(eligible(options, spec.field_type)) for spec in fields]
    open_fields = [f for f, rows in enumerate(asked) if len(rows)]
    scored = {
        f: _logits(model, page, fields[f], asked[f], known.get(fields[f].key, []), passages, encode)
        for f in open_fields
    }
    logits: dict[int, Logits] = {f: values for f, (values, _) in scored.items()}
    if model.joint and len(open_fields) > 1:
        queries = np.stack(
            [
                model.query(fields[f].label.strip(), fields[f].description.strip())
                for f in open_fields
            ]
        )
        together = match_fields(
            list(logits.values()),
            [asked[f] for f in open_fields],
            len(options),
            ~model.alike(queries),
        )
        logits = dict(zip(open_fields, together, strict=True))
    results = [
        _decide(
            model, spec, options, asked[f], logits[f], scored[f][1], len(known.get(spec.key, []))
        )
        if f in logits
        else PrismResult(spec.key, "none", "no_option_of_this_type")
        for f, spec in enumerate(fields)
    ]
    diagnostics["durationMs"] = round((time.perf_counter() - started) * 1000, 1)
    return PrismRun(results, diagnostics)
