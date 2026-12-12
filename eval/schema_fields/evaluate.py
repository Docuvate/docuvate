# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Score an extractor on the synthetic split. Prints per-field and macro metrics as JSON."""

from __future__ import annotations

import argparse
import json
import resource
import statistics
import sys
import time
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

import pdfplumber

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "apps" / "worker" / "src"))

from eval.schema_fields.corpus import FIELD_TYPES, FIELDS, SCHEMA, Sample, generate  # noqa: E402
from eval.schema_fields.normalize import normalize  # noqa: E402


@dataclass
class Page:
    text: str
    words: list[dict]
    width: float
    height: float


@dataclass
class Prediction:
    value: str
    confidence: float


Extractor = Callable[[list[Page]], dict[str, Prediction]]


def load_pages(pdf: Path) -> list[Page]:
    with pdfplumber.open(pdf) as doc:
        return [
            Page(
                p.extract_text() or "",
                p.extract_words(keep_blank_chars=False, use_text_flow=True),
                p.width,
                p.height,
            )
            for p in doc.pages
        ]


def baseline_extractor(examples: list[dict] | None = None) -> Extractor:
    """Today's worker path for user-defined fields: label text search (+ correction anchors)."""
    from docuvate_worker.infrastructure.extractors.label_custom_fields import (
        extract_label_custom_fields,
    )

    specs = [{"key": k, "label": SCHEMA[k][0], "field_type": FIELD_TYPES[k]} for k in FIELDS]

    def run(pages: list[Page]) -> dict[str, Prediction]:
        text = "\n".join(p.text for p in pages)
        out = extract_label_custom_fields(
            text, tag_name="Rechnung", fields=specs, examples=examples
        )
        return {f.key: Prediction(f.value, float(f.confidence or 0.0)) for f in out}

    return run


def score(samples: list[Sample], extractor: Extractor, split: str) -> dict:
    per = {k: {"tp": 0, "fp": 0, "fn": 0, "confs": []} for k in FIELDS}
    latencies = []
    for sample in [s for s in samples if s.split == split]:
        pages = load_pages(sample.pdf)
        t0 = time.perf_counter()
        preds = extractor(pages)
        latencies.append((time.perf_counter() - t0) * 1000)
        for key in FIELDS:
            truth = sample.truth.values[key]
            gold = normalize(FIELD_TYPES[key], truth) if FIELD_TYPES[key] == "text" else truth
            if FIELD_TYPES[key] == "currency":
                gold = truth
            pred = preds.get(key)
            if pred is None or not pred.value.strip():
                per[key]["fn"] += 1
                continue
            got = normalize(FIELD_TYPES[key], pred.value)
            ok = got == gold
            per[key]["confs"].append((pred.confidence, ok))
            if ok:
                per[key]["tp"] += 1
            else:
                per[key]["fp"] += 1
                per[key]["fn"] += 1
    result = {"split": split, "fields": {}}
    f1s = []
    for key, c in per.items():
        p = c["tp"] / (c["tp"] + c["fp"]) if c["tp"] + c["fp"] else 0.0
        r = c["tp"] / (c["tp"] + c["fn"]) if c["tp"] + c["fn"] else 0.0
        f1 = 2 * p * r / (p + r) if p + r else 0.0
        f1s.append(f1)
        result["fields"][key] = {
            "precision": round(p, 3),
            "recall": round(r, 3),
            "f1": round(f1, 3),
            "predicted": c["tp"] + c["fp"],
        }
    result["macro_f1"] = round(statistics.mean(f1s), 3)
    result["latency_ms_p50"] = round(statistics.median(latencies), 1) if latencies else None
    result["latency_ms_p95"] = (
        round(sorted(latencies)[int(0.95 * (len(latencies) - 1))], 1) if latencies else None
    )
    result["peak_rss_mb"] = round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024, 1)
    return result


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="/tmp/docuvate-schema-fields")
    ap.add_argument("--per-family", type=int, default=40)
    ap.add_argument("--extractor", default="baseline")
    ap.add_argument("--shots", type=int, default=3)
    args = ap.parse_args()
    samples = generate(Path(args.out), per_family=args.per_family)
    if args.extractor == "baseline-fewshot":
        # Best case for today's path: the exact label wording of k confirmed documents per family.
        import random

        rng = random.Random(1)
        shots = []
        for fam in {s.family for s in samples}:
            fam_samples = [s for s in samples if s.family == fam]
            rng.shuffle(fam_samples)
            shots += fam_samples[: args.shots]
        examples = [
            {"field_key": k, "field_type": FIELD_TYPES[k], "label": s.truth.shown[k]}
            for s in shots
            for k in FIELDS
            if k in s.truth.shown
        ]
        shot_ids = {s.doc_id for s in shots}
        samples = [s for s in samples if s.doc_id not in shot_ids]
        ex = baseline_extractor(examples)
    elif args.extractor == "baseline":
        ex = baseline_extractor()
    else:
        from eval.schema_fields.ranker_eval import ranker_extractor

        ex = ranker_extractor(samples)
    report = {
        "extractor": args.extractor,
        "train": score(samples, ex, "train"),
        "test": score(samples, ex, "test"),
    }
    print(json.dumps(report, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
