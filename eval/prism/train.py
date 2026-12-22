# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Fit Prism's two heads on labelled documents (CPU), calibrate, and write an artifact.

The artifact is written as not approved. See README.md before training on anything you did not
create or license yourself.
"""

from __future__ import annotations

import argparse
import time
from pathlib import Path
from typing import Any

import numpy as np
from docuvate_worker.infrastructure.ml.prism.artifact import (
    FIXTURE_ENCODER_ID,
    PathModel,
    encoder_space_id,
)
from docuvate_worker.infrastructure.ml.prism.features import DIRECT_FEATURES
from docuvate_worker.infrastructure.ml.prism.fit import fit_listwise, write_artifact
from docuvate_worker.infrastructure.ml.prism.ranker import (
    direct_posterior,
    relation_posterior,
)
from docuvate_worker.infrastructure.ml.schema_fields.ranker import (
    fit_platt,
    threshold_for_precision,
)

from eval.prism.common import (
    Document,
    Views,
    direct_groups,
    load,
    relation_groups,
    sha256_file,
    split_groups,
)

MIN_ACCEPTED = 20
TARGET_PRECISION = 0.95


def as_model(fitted: dict[str, Any], a: float = 1.0, b: float = 0.0) -> PathModel:
    return PathModel(
        mean=np.asarray(fitted["mean"]),
        std=np.asarray(fitted["std"]),
        weights=np.asarray(fitted["weights"]),
        calib_a=a,
        calib_b=b,
        accept=None,
        review=0.0,
    )


def predictions(
    docs: list[Document], views: Views, path: str, model: PathModel
) -> list[tuple[float, bool, bool]]:
    """(top probability, top is correct, value present) per query."""
    out = []
    for doc in docs:
        ctx = views.context(doc)
        for spec in doc.fields:
            query = views.query(spec)
            posterior = (
                relation_posterior(ctx, query, model)[0]
                if path == "relation"
                else direct_posterior(ctx, query, model)
            )
            best = int(np.argmax(posterior[:-1]))
            out.append((float(posterior[best]), best in spec.values, bool(spec.values)))
    return out


def calibrate(rows: list[tuple[float, bool, bool]]) -> dict[str, float | None]:
    probs = [r[0] for r in rows]
    correct = [r[1] for r in rows]
    a, b = fit_platt(probs, correct)
    clipped = np.clip(probs, 1e-6, 1 - 1e-6)
    calibrated = 1 / (1 + np.exp(-(a * np.log(clipped / (1 - clipped)) + b)))
    positives = sum(r[2] for r in rows)
    review, best_f1 = 0.0, -1.0
    for threshold in np.unique(calibrated):
        chosen = calibrated >= threshold
        hits = sum(c for c, keep in zip(correct, chosen, strict=True) if keep)
        f1 = 2 * hits / max(int(chosen.sum()) + positives, 1)
        if f1 > best_f1:
            review, best_f1 = float(threshold), f1
    accept = threshold_for_precision(calibrated.tolist(), correct, TARGET_PRECISION)
    # No threshold that reaches the target on enough queries means: never accept automatically.
    enough = int((calibrated >= accept).sum()) >= MIN_ACCEPTED
    return {
        "a": a,
        "b": b,
        "review": review,
        "accept": float(accept) if accept <= 1 and enough else None,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True, help="artifact root directory")
    parser.add_argument("--artifact-id", required=True)
    parser.add_argument("--encoder", choices=("e5", "fixture"), default="e5")
    parser.add_argument("--seed", type=int, default=240)
    parser.add_argument("--hold-out-key", action="append", default=[])
    parser.add_argument("--data-license", default="unspecified")
    parser.add_argument(
        "--commercial-use",
        choices=("verified", "unverified", "research-only"),
        default="unverified",
    )
    args = parser.parse_args()

    started = time.perf_counter()
    docs = load(args.data)
    fit_docs, cal_docs = split_groups(docs, args.seed)
    views = Views(args.encoder)
    excluded = set(args.hold_out_key)
    columns = list(range(len(DIRECT_FEATURES)))
    paths = {"direct": fit_listwise(direct_groups(fit_docs, views, columns, excluded))}
    links = relation_groups(fit_docs, views, excluded)
    if links:
        paths["relation"] = fit_listwise(links)
    calibration = {}
    for name, fitted in paths.items():
        rows = predictions(cal_docs, views, name, as_model(fitted))
        calibration[name] = calibrate(rows)
    fixture = args.encoder == "fixture"
    directory = write_artifact(
        args.out,
        args.artifact_id,
        paths,
        encoder_space=FIXTURE_ENCODER_ID if fixture else encoder_space_id(),
        calibration=calibration,
        license_info={"data": args.data_license, "commercialUse": args.commercial_use},
        provenance={
            "dataSha256": sha256_file(args.data),
            "seed": args.seed,
            "documents": {"fit": len(fit_docs), "calibration": len(cal_docs)},
            "groups": len({d.group for d in docs}),
            "heldOutKeys": sorted(excluded),
            "anchorSupervision": bool(links),
            "queries": {name: fitted["groups"] for name, fitted in paths.items()},
        },
        fixture=fixture,
    )
    print(
        f"wrote {directory} in {time.perf_counter() - started:.1f}s; "
        f"converged={ {n: p['converged'] for n, p in paths.items()} } "
        f"accept={ {n: c['accept'] for n, c in calibration.items()} }"
    )


if __name__ == "__main__":
    main()
