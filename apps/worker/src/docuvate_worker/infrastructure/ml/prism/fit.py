# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""CPU fitting of the two linear heads (listwise softmax with an explicit NULL) and artifacts."""

from __future__ import annotations

import hashlib
import json
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import numpy.typing as npt
from scipy.optimize import minimize

from docuvate_worker.domain.representation.constants import EMBEDDING_DIM

from .artifact import KIND, PATH_FEATURES, SCHEMA_VERSION
from .features import Array

L2 = 0.003


@dataclass(frozen=True)
class Group:
    """One choice: candidate feature rows and which are correct. NULL is added by the fit."""

    rows: Array
    correct: npt.NDArray[np.bool_]


def fit_listwise(groups: Sequence[Group]) -> dict[str, Any]:
    """mean/std over candidate rows, then L-BFGS on the listwise loss; the last weight is NULL."""
    if not groups:
        raise ValueError("no training groups")
    real = np.concatenate([g.rows for g in groups])
    mean = real.mean(0)
    std = np.maximum(real.std(0), 1e-4)
    blocks, targets, lengths = [], [], []
    for group in groups:
        z = np.clip((group.rows - mean) / std, -10, 10)
        z = np.column_stack([z, np.zeros(len(z))])
        null = np.zeros((1, z.shape[1]))
        null[0, -1] = 1.0
        y = np.append(group.correct.astype(np.float64), float(not group.correct.any()))
        blocks.append(np.vstack([z, null]))
        targets.append(y / y.sum())
        lengths.append(len(y))
    x = np.concatenate(blocks)
    y = np.concatenate(targets)
    size = np.array(lengths)
    start = np.r_[0, np.cumsum(size)[:-1]]
    n = len(size)

    def objective(w: Array) -> tuple[float, Array]:
        s = x @ w
        top = np.maximum.reduceat(s, start)
        e = np.exp(s - np.repeat(top, size))
        den = np.add.reduceat(e, start)
        loss = float((top + np.log(den)).sum() - s @ y) / n + 0.5 * L2 * float(w @ w)
        grad = x.T @ (e / np.repeat(den, size) - y) / n + L2 * w
        return loss, np.asarray(grad, dtype=np.float64)

    result = minimize(  # type: ignore[call-overload]  # jac=True returns (loss, gradient)
        objective,
        np.zeros(x.shape[1]),
        method="L-BFGS-B",
        jac=True,
        options={"maxiter": 250, "ftol": 1e-11, "gtol": 1e-6},
    )
    return {
        "mean": mean.tolist(),
        "std": std.tolist(),
        "weights": np.asarray(result.x).tolist(),
        "converged": bool(result.success),
        "groups": n,
    }


def write_artifact(
    root: Path,
    artifact_id: str,
    paths: dict[str, dict[str, Any]],
    *,
    encoder_space: str,
    calibration: dict[str, dict[str, float | None]],
    license_info: dict[str, str],
    provenance: dict[str, Any],
    fixture: bool = False,
) -> Path:
    """Write manifest.json + weights.json. Release status always starts as not approved."""
    directory = root / artifact_id
    directory.mkdir(parents=True, exist_ok=False)
    weights = {
        name: {
            "features": list(PATH_FEATURES[name]),
            "mean": model["mean"],
            "std": model["std"],
            "weights": model["weights"],
        }
        for name, model in paths.items()
    }
    weights_bytes = json.dumps(weights, indent=1, allow_nan=False).encode()
    manifest = {
        "schemaVersion": SCHEMA_VERSION,
        "kind": KIND,
        "artifactId": artifact_id,
        "encoder": {"spaceId": encoder_space, "dim": EMBEDDING_DIM},
        "weightsSha256": hashlib.sha256(weights_bytes).hexdigest(),
        "calibration": calibration,
        "license": license_info,
        "release": {"status": "not_approved"},
        "provenance": provenance,
        "fixture": fixture,
    }
    (directory / "weights.json").write_bytes(weights_bytes)
    (directory / "manifest.json").write_text(json.dumps(manifest, indent=1, allow_nan=False))
    return directory
