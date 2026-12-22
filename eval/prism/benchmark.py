# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Compare the incumbent ranker and Prism arms on one frozen test set with identical units.

Arms are fitted on --train only (grouped fit/calibration); --test is scored once. Grounded
metrics count an answer only if it names an annotated source unit.
"""

from __future__ import annotations

import argparse
import collections
import json
import platform
import resource
import time
from pathlib import Path
from typing import Any

import numpy as np
from docuvate_worker.infrastructure.ml.prism.features import (
    DIRECT_FEATURES,
    layout_context,
)
from docuvate_worker.infrastructure.ml.prism.fit import fit_listwise
from docuvate_worker.infrastructure.ml.prism.ranker import (
    ExampleViews,
    direct_posterior,
    example_similarity,
    fuse_examples,
    relation_posterior,
)
from docuvate_worker.infrastructure.ml.schema_fields.features import FieldDef
from docuvate_worker.infrastructure.ml.schema_fields.service import run_schema_fields

from eval.prism.common import (
    Document,
    Views,
    direct_groups,
    load,
    relation_groups,
    sha256_file,
    split_groups,
)
from eval.prism.train import as_model, calibrate, predictions

S, C, L, B = list(range(3)), list(range(3, 9)), list(range(9, 15)), list(range(15, 23))
ABLATIONS = {"S": S, "SC": S + C, "SL": S + L, "SCL": S + C + L, "SCLB": S + C + L + B}
BUDGETS = (0, 3, 10, 25, 50)
SEEDS = (240, 241, 242)
FULL = list(range(len(DIRECT_FEATURES)))


class Block:
    def __init__(self, doc: Document, i: int) -> None:
        self.text = doc.texts[i]
        self.page = int(doc.pages[i]) + 1
        x0, y0, x1, y1 = doc.boxes[i]
        self.x, self.y, self.width, self.height = x0, y0, x1 - x0, y1 - y0


def same_answer(doc: Document, unit: int, value: str, bbox: Any) -> bool:
    """Same text (ignoring spacing, case, edge punctuation) on a box that overlaps the unit."""

    def norm(text: str) -> str:
        return "".join(text.split()).casefold().strip(".,:;")

    x0, y0, x1, y1 = doc.boxes[unit]
    overlaps = min(x1, bbox[2]) > max(x0, bbox[0]) and min(y1, bbox[3]) > max(y0, bbox[1])
    return bool(overlaps and norm(doc.texts[unit]) == norm(value))


def _row(doc: Document, spec: Any, scores: np.ndarray, confidence: float, accept: bool) -> dict:
    order = sorted(range(len(scores)), key=lambda i: (-scores[i], doc.unit_ids[i]))
    hits = [i in spec.values for i in order[:5]]
    return {
        "doc": doc.doc_id,
        "group": doc.group,
        "key": spec.key,
        "positive": bool(spec.values),
        "explicit": bool(spec.anchors),
        "hit1": bool(hits[:1] and hits[0]),
        "hit3": any(hits[:3]),
        "hit5": any(hits),
        "confidence": confidence,
        "accept": accept,
    }


def summarize(rows: list[dict]) -> dict[str, Any]:
    positives = sum(r["positive"] for r in rows)
    predicted = sum(r["accept"] for r in rows)
    tp = sum(r["accept"] and r["hit1"] for r in rows)
    docs: dict[str, bool] = collections.defaultdict(lambda: True)
    for r in rows:
        right = (r["accept"] and r["hit1"]) if r["positive"] else not r["accept"]
        docs[r["doc"]] &= right
    curve, hits = [], 0
    for n, r in enumerate(sorted(rows, key=lambda r: -r["confidence"]), 1):
        hits += r["hit1"]
        curve.append((hits / n, hits / max(positives, 1), n / len(rows)))
    at95 = [c for i, c in enumerate(curve) if c[0] >= 0.95 and i + 1 >= 20]
    return {
        "queries": len(rows),
        "positives": positives,
        "recall@1": sum(r["hit1"] for r in rows) / max(positives, 1),
        "recall@3": sum(r["hit3"] for r in rows) / max(positives, 1),
        "recall@5": sum(r["hit5"] for r in rows) / max(positives, 1),
        "precision": tp / max(predicted, 1),
        "recall": tp / max(positives, 1),
        "f1": 2 * tp / max(predicted + positives, 1),
        "absentFalsePositives": sum(r["accept"] and not r["positive"] for r in rows),
        "completeDocuments": sum(docs.values()) / max(len(docs), 1),
        "maxRecallAtPrecision95": max((c[1] for c in at95), default=0.0),
        "curve": [curve[i] for i in range(0, len(curve), max(1, len(curve) // 50))],
    }


def bootstrap(a: list[dict], b: list[dict], seed: int = 240) -> dict[str, Any]:
    """Paired bootstrap over groups of recall@1 and F1 differences (b - a), in points."""
    by: dict[str, np.ndarray] = collections.defaultdict(lambda: np.zeros(7))
    for x, y in zip(a, b, strict=True):
        by[x["group"]] += [
            x["positive"], x["hit1"], y["hit1"], x["accept"], y["accept"],
            x["accept"] and x["hit1"], y["accept"] and y["hit1"],
        ]  # fmt: skip
    m = np.array(list(by.values()), dtype=float)
    rng = np.random.default_rng(seed)
    samples = np.stack([m[rng.integers(len(m), size=len(m))].sum(0) for _ in range(2000)])

    def delta(t: np.ndarray) -> np.ndarray:
        pos, a1, b1, ap, bp, at, bt = t.T
        return 100 * np.column_stack(
            [
                (b1 - a1) / np.maximum(pos, 1),
                2 * bt / np.maximum(bp + pos, 1) - 2 * at / np.maximum(ap + pos, 1),
            ]
        )

    low, high = np.percentile(delta(samples), [2.5, 97.5], axis=0)
    point = delta(m.sum(0)[None])[0]
    return {
        "recall@1": [point[0], low[0], high[0]],
        "f1": [point[1], low[1], high[1]],
        "groups": len(m),
    }


def run(train: list[Document], test: list[Document], views: Views, held: str | None) -> dict:
    """All arms; with ``held``, that key is absent from fitting and is the only one scored."""
    excluded = {held} if held else set()
    fit_docs, cal_docs = split_groups(train, 240)
    seen_cal = [
        Document(**{**d.__dict__, "fields": [f for f in d.fields if f.key not in excluded]})
        for d in cal_docs
    ]
    arms: dict[str, list[dict]] = collections.defaultdict(list)
    heads: dict[str, tuple[Any, list[int] | None, dict]] = {}
    for name, cols in ABLATIONS.items():
        fitted = fit_listwise(direct_groups(fit_docs, views, cols, excluded))
        full = {
            "mean": np.zeros(len(FULL)),
            "std": np.ones(len(FULL)),
            "weights": np.zeros(len(FULL) + 1),
        }
        full["mean"][cols], full["std"][cols] = fitted["mean"], fitted["std"]
        full["weights"][cols] = fitted["weights"][:-1]
        full["weights"][-1] = fitted["weights"][-1]
        heads[name] = (
            full,
            cols,
            calibrate(predictions(seen_cal, views, "direct", as_model(full))),
        )
    links = relation_groups(fit_docs, views, excluded)
    if links:
        fitted = fit_listwise(links)
        cal = calibrate(predictions(seen_cal, views, "relation", as_model(fitted)))
        heads["G"] = (fitted, None, cal)

    started = time.perf_counter()
    for doc in test:
        ctx = views.context(doc)
        specs = [f for f in doc.fields if held is None or f.key == held]
        for spec in specs:
            query = views.query(spec)
            sim = ctx.s @ query
            arms["raw-e5"].append(_row(doc, spec, sim, float(sim.max()), False))
            posteriors = {}
            for name, (model, cols, cal) in heads.items():
                head = as_model(model, cal["a"], cal["b"])
                p = (
                    relation_posterior(ctx, query, head)[0]
                    if cols is None
                    else direct_posterior(ctx, query, head)
                )
                posteriors[name] = p
                confidence = head.calibrate(float(p[:-1].max()))
                accept = confidence >= cal["review"] and p[:-1].max() > p[-1]
                arms[name].append(_row(doc, spec, p[:-1], confidence, bool(accept)))
            if "G" in posteriors:
                direct, g = arms["SCLB"][-1], arms["G"][-1]
                pick = g if g["confidence"] >= direct["confidence"] else direct
                arms["gate(SCLB,G)"].append(pick)
                mean = (posteriors["SCLB"] + posteriors["G"]) / 2
                arms["mean(SCLB,G)"].append(
                    _row(doc, spec, mean[:-1], float(mean[:-1].max()), False)
                )
                union = {**direct}
                for k in ("hit1", "hit3", "hit5"):
                    union[k] = direct[k] or g[k]
                union["accept"] = False
                arms["union-oracle(SCLB,G)"].append(union)
        if specs:
            blocks = [Block(doc, i) for i in range(len(doc.texts))]
            defs = [FieldDef(f.key, f.label, f.field_type, f.description) for f in specs]
            _, results = run_schema_fields(blocks, defs, [])
            answers = {r.key: r for r in results}
            for spec in specs:
                r = answers.get(spec.key)
                matched = r is not None and any(
                    same_answer(doc, i, r.value, r.bbox) for i in spec.values
                )
                scores = np.zeros(len(doc.texts))
                row = _row(doc, spec, scores, r.confidence if r else 0.0, False)
                row.update(hit1=matched, hit3=matched, hit5=matched)
                row["accept"] = bool(r and not r.abstained)
                arms["incumbent"].append(row)
    seconds = time.perf_counter() - started
    return {"arms": dict(arms), "scoreSeconds": seconds}


def support_curve(train: list[Document], test: list[Document], views: Views) -> dict:
    """Recall@k of the zero-shot direct head plus k confirmed examples (S and SL), per key."""
    keys = sorted({f.key for d in test for f in d.fields})
    out: dict[str, Any] = {}
    for key in keys:
        fitted = fit_listwise(direct_groups(split_groups(train, 240)[0], views, FULL, {key}))
        head = as_model(fitted)
        for seed in SEEDS:
            rng = np.random.default_rng(seed)
            by_group: dict[str, list[tuple[Document, int]]] = collections.defaultdict(list)
            for doc in train:
                for spec in doc.fields:
                    if spec.key == key and spec.values:
                        by_group[doc.group].append((doc, min(spec.values)))
            names = sorted(by_group)
            chosen = [
                by_group[names[i]][int(rng.integers(len(by_group[names[i]])))]
                for i in rng.permutation(len(names))
            ]
            support = []
            for doc, unit in chosen[: max(BUDGETS)]:
                ctx = views.context(doc)
                support.append(ExampleViews(ctx.s[unit], layout_context(ctx.s, ctx.geometry)[unit]))
            for budget in BUDGETS:
                for name in ("S", "SL"):
                    for doc in test:
                        for spec in (f for f in doc.fields if f.key == key and f.values):
                            ctx = views.context(doc)
                            p = direct_posterior(ctx, views.query(spec), head)
                            use = support[:budget]
                            if not use:
                                scores = p[:-1]
                            else:
                                sim = (
                                    (ctx.s @ np.stack([e.s for e in use]).T).max(1)
                                    if name == "S"
                                    else example_similarity(ctx, use)
                                )
                                scores = fuse_examples(p, sim)
                            row = _row(doc, spec, scores, 0.0, False)
                            tally = out.setdefault(
                                f"{name}@{budget}",
                                {"n": 0, "r1": 0, "r3": 0, "r5": 0, "support": []},
                            )
                            tally["n"] += 1
                            tally["r1"] += row["hit1"]
                            tally["r3"] += row["hit3"]
                            tally["r5"] += row["hit5"]
                            tally["support"].append(len(use))
    return {
        name: {
            "recall@1": t["r1"] / t["n"],
            "recall@3": t["r3"] / t["n"],
            "recall@5": t["r5"] / t["n"],
            "queries": t["n"],
            "meanSupportUsed": float(np.mean(t["support"])),
        }
        for name, t in out.items()
    }


def report(result: dict) -> dict:
    arms = result["arms"]
    out = {
        "scoreSeconds": result["scoreSeconds"],
        "arms": {name: summarize(rows) for name, rows in arms.items()},
        "perKey": {
            name: {
                key: summarize([r for r in rows if r["key"] == key])["recall@1"]
                for key in sorted({r["key"] for r in rows})
            }
            for name, rows in arms.items()
        },
        # Annotation-based diagnostic for evaluation only; never an inference feature.
        "explicitAnchorRecall@1": {
            name: {
                str(flag): summarize([r for r in rows if r["explicit"] == flag])["recall@1"]
                for flag in (True, False)
                if any(r["explicit"] == flag for r in rows)
            }
            for name, rows in arms.items()
        },
        "vsIncumbent": {
            name: bootstrap(arms["incumbent"], rows)
            for name, rows in arms.items()
            if name in ("SCLB", "G", "gate(SCLB,G)")
        },
    }
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--train", type=Path, required=True)
    parser.add_argument("--test", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--encoder", choices=("e5", "fixture"), default="e5")
    parser.add_argument("--leave-key-out", action="store_true")
    parser.add_argument("--skip-support", action="store_true")
    args = parser.parse_args()

    train, test = load(args.train), load(args.test)
    shared = {d.group for d in train} & {d.group for d in test}
    if shared:
        raise SystemExit(f"train and test share {len(shared)} groups; the test must be disjoint")
    views = Views(args.encoder)
    result: dict[str, Any] = {
        "train": {"sha256": sha256_file(args.train), "documents": len(train)},
        "test": {
            "sha256": sha256_file(args.test),
            "documents": len(test),
            "groups": len({d.group for d in test}),
            "sources": dict(collections.Counter(d.source for d in test)),
            "languages": dict(collections.Counter(d.lang for d in test)),
        },
        "encoder": args.encoder,
        "machine": platform.machine(),
        "known": report(run(train, test, views, None)),
    }
    if args.leave_key_out:
        merged: dict[str, list[dict]] = collections.defaultdict(list)
        seconds = 0.0
        for key in sorted({f.key for d in test for f in d.fields}):
            part = run(train, test, views, key)
            seconds += part["scoreSeconds"]
            for name, rows in part["arms"].items():
                merged[name].extend(rows)
        result["unseenKey"] = report({"arms": dict(merged), "scoreSeconds": seconds})
    if not args.skip_support:
        result["support"] = support_curve(train, test, views)
    result["peakRssMiB"] = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
    args.out.write_text(json.dumps(result, indent=1, default=float))
    for regime in ("known", "unseenKey"):
        for name, m in result.get(regime, {}).get("arms", {}).items():
            print(
                f"{regime:9} {name:22} R@1 {m['recall@1']:.3f} P {m['precision']:.3f} "
                f"R {m['recall']:.3f} F1 {m['f1']:.3f}"
            )
    print(f"wrote {args.out}")


if __name__ == "__main__":
    main()
