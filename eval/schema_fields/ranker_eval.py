# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Train and evaluate the schema-field ranker on the synthetic corpus.

Protocols (all on layouts *and* label wordings never seen in training):
  zero-shot   – only the schema (name + meaning) is known.
  few-shot k  – a person confirmed k documents of the layout family; the rest is scored.
  new field   – the field is removed from training entirely (a field the model never saw).
"""

from __future__ import annotations

import argparse
import json
import random
import resource
import sys
import time
from collections import defaultdict
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "apps" / "worker" / "src"))

from eval.schema_fields.corpus import FIELD_TYPES, FIELDS, SCHEMA, Sample, generate  # noqa: E402
from eval.schema_fields.normalize import normalize  # noqa: E402

from docuvate_worker.infrastructure.extractors.pdf_native import (
    try_extract_pdf_native,
)
from docuvate_worker.infrastructure.ml.schema_fields.blocks import blocks_to_words  # noqa: E402
from docuvate_worker.infrastructure.ml.schema_fields.candidates import (  # noqa: E402
    Candidate,
    Word,
    extract_candidates,
    group_lines,
)
from docuvate_worker.infrastructure.ml.schema_fields.encoder import (  # noqa: E402
    E5Encoder,
    HashedNgramEncoder,
)
from docuvate_worker.infrastructure.ml.schema_fields.features import (  # noqa: E402
    Exemplar,
    FieldDef,
    build_matrix,
    signature,
)
from docuvate_worker.infrastructure.ml.schema_fields.ranker import (  # noqa: E402
    RankerModel,
    fit_platt,
    threshold_for_precision,
    train,
)


def load_words(pdf: Path) -> list[Word]:
    """Same path as production: the worker's native PDF blocks, then blocks → words."""
    native = try_extract_pdf_native(pdf.read_bytes())
    if native is None:
        return []
    return blocks_to_words(native[1])


def gold(sample: Sample, key: str) -> str:
    raw = sample.truth.values[key]
    return normalize("text", raw) if FIELD_TYPES[key] == "text" else raw


def correct(c: Candidate, key: str, want: str) -> bool:
    return normalize(FIELD_TYPES[key], c.value) == want


def spec_for(key: str, exemplars: list[Exemplar] | None = None) -> FieldDef:
    label, desc = SCHEMA[key]
    return FieldDef(key, label, FIELD_TYPES[key], desc, exemplars=exemplars or [])


class Doc:
    def __init__(self, sample: Sample) -> None:
        self.sample = sample
        self.cands = extract_candidates(group_lines(load_words(sample.pdf)))


def groups_for(docs: list[Doc], keys: tuple[str, ...], encoder, exemplars=None):
    out = []
    for d in docs:
        for k in keys:
            m = build_matrix(
                spec_for(k, (exemplars or {}).get((d.sample.family, k))), d.cands, encoder
            )
            y = np.array([correct(c, k, gold(d.sample, k)) for c in d.cands], dtype=np.float64)
            out.append((d, k, m, y))
    return out


def learn_exemplars(docs: list[Doc], keys, encoder) -> dict:
    """What a person's confirmations teach: context, value form and layout signature."""
    ex: dict = defaultdict(list)
    for d in docs:
        for k in keys:
            m = build_matrix(spec_for(k), d.cands, encoder)
            for i, c in enumerate(d.cands):
                if correct(c, k, gold(d.sample, k)):
                    ex[(d.sample.family, k)].append(
                        Exemplar(f"{c.above} {c.left}", c.value, signature(m[i]))
                    )
                    break
    return ex


def evaluate(model: RankerModel, groups, target: float, threshold: float | None = None) -> dict:
    per = defaultdict(lambda: {"n": 0, "ok": 0, "cand_recall": 0})
    probs, oks = [], []
    for _d, k, m, y in groups:
        per[k]["n"] += 1
        per[k]["cand_recall"] += int(y.sum() > 0)
        best, prob = model.pick(m)
        ok = best >= 0 and bool(y[best])
        per[k]["ok"] += int(ok)
        probs.append(prob)
        oks.append(ok)
    thr = threshold if threshold is not None else threshold_for_precision(probs, oks, target)
    accepted = [ok for p, ok in zip(probs, oks, strict=True) if p >= thr]
    bins = np.linspace(0, 1, 11)
    ece = 0.0
    for lo, hi in zip(bins[:-1], bins[1:], strict=True):
        idx = [i for i, p in enumerate(probs) if lo <= p < hi or (hi == 1 and p == 1)]
        if idx:
            ece += (
                len(idx)
                / len(probs)
                * abs(np.mean([probs[i] for i in idx]) - np.mean([oks[i] for i in idx]))
            )
    return {
        "accuracy": round(sum(oks) / len(oks), 3),
        "candidate_recall": round(sum(v["cand_recall"] for v in per.values()) / len(oks), 3),
        "precision_at_threshold": round(sum(accepted) / len(accepted), 3) if accepted else None,
        "coverage_at_threshold": round(len(accepted) / len(oks), 3),
        "threshold": round(float(thr), 3),
        "ece": round(float(ece), 3),
        "per_field_accuracy": {k: round(v["ok"] / v["n"], 3) for k, v in per.items()},
    }


def fit(train_groups, families) -> RankerModel:
    w = train([(m, y) for _d, _k, m, y in train_groups])
    # Calibrate on held-out families (leave one family out) so scores are not self-confirmed.
    margins, oks = [], []
    for fam in families:
        inner = [(m, y) for d, _k, m, y in train_groups if d.sample.family != fam]
        held = [(m, y) for d, _k, m, y in train_groups if d.sample.family == fam]
        wf = train(inner)
        probe = RankerModel(wf)
        for m, y in held:
            if m.shape[0] == 0:
                continue
            s = m @ wf
            p = np.exp(s - s.max()) / np.exp(s - s.max()).sum()
            b = int(np.argmax(p))
            margins.append(float(p[b]))
            oks.append(bool(y[b]))
        del probe
    a, b = fit_platt(margins, oks)
    return RankerModel(w, a, b)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="/tmp/docuvate-schema-fields")
    ap.add_argument("--per-family", type=int, default=40)
    ap.add_argument("--encoder", choices=["ngram", "e5"], default="ngram")
    ap.add_argument("--shots", type=int, default=3)
    ap.add_argument("--target", type=float, default=0.95)
    ap.add_argument("--save", default="")
    args = ap.parse_args()
    encoder = HashedNgramEncoder() if args.encoder == "ngram" else E5Encoder()
    samples = generate(Path(args.out), per_family=args.per_family)
    t0 = time.perf_counter()
    docs = [Doc(s) for s in samples]
    train_docs = [d for d in docs if d.sample.split == "train"]
    test_docs = [d for d in docs if d.sample.split == "test"]
    train_fams = sorted({d.sample.family for d in train_docs})

    train_groups = groups_for(train_docs, FIELDS, encoder)
    model = fit(train_groups, train_fams)
    cal_groups = train_groups
    cal = evaluate(model, cal_groups, args.target)
    thr = cal["threshold"]

    report: dict = {
        "encoder": encoder.name,
        "train_docs": len(train_docs),
        "test_docs": len(test_docs),
    }
    report["zero_shot"] = evaluate(model, groups_for(test_docs, FIELDS, encoder), args.target, thr)

    # Few-shot: k confirmed documents per unseen family teach exemplars.
    rng = random.Random(1)
    by_fam = defaultdict(list)
    for d in test_docs:
        by_fam[d.sample.family].append(d)
    shots, rest = [], []
    for fam, ds in by_fam.items():
        rng.shuffle(ds)
        shots += ds[: args.shots]
        rest += ds[args.shots :]
    exemplars = learn_exemplars(shots, FIELDS, encoder)
    # Retrain with exemplar features active (train families learn from their own few shots).
    tr_shots = []
    for fam in train_fams:
        fam_docs = [d for d in train_docs if d.sample.family == fam]
        tr_shots += fam_docs[: args.shots]
    tr_ex = learn_exemplars(tr_shots, FIELDS, encoder)
    model_fs = fit(groups_for(train_docs, FIELDS, encoder, tr_ex), train_fams)
    report[f"few_shot_{args.shots}"] = evaluate(
        model_fs, groups_for(rest, FIELDS, encoder, exemplars), args.target, thr
    )

    # New field: train without it, score it zero-shot.
    new_field = {}
    for k in FIELDS:
        keys = tuple(f for f in FIELDS if f != k)
        m_k = fit([g for g in train_groups if g[1] in keys], train_fams)
        new_field[k] = evaluate(m_k, groups_for(test_docs, (k,), encoder), args.target, thr)[
            "accuracy"
        ]
    report["new_field_zero_shot_accuracy"] = new_field
    report["seconds_total"] = round(time.perf_counter() - t0, 1)
    report["peak_rss_mb"] = round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024, 1)
    if args.save:
        payload = model_fs.to_json()
        payload["encoder"] = encoder.name
        payload["threshold"] = thr
        payload["training"] = {
            "corpus": "eval/schema_fields synthetic invoices (generated, no third-party data)",
            "families": list(train_fams),
            "target_precision": args.target,
            "few_shot_test": report[f"few_shot_{args.shots}"],
        }
        Path(args.save).write_text(json.dumps(payload, indent=1, ensure_ascii=False) + "\n")
    print(json.dumps(report, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
