# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Candidate ranker: logistic scoring per candidate, softmax per field, Platt calibration."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
from scipy.optimize import minimize

from ._types import FloatArray, Vector
from .features import FEATURES


@dataclass
class RankerModel:
    weights: FloatArray
    calib_a: float = 1.0
    calib_b: float = 0.0
    version: str = "schema-fields-0.1"

    def scores(self, matrix: FloatArray) -> FloatArray:
        return matrix @ self.weights

    def pick(self, matrix: FloatArray) -> tuple[int, float]:
        """Best candidate and the calibrated probability that it is right."""
        if matrix.shape[0] == 0:
            return -1, 0.0
        s = self.scores(matrix)
        z = s - s.max()
        p = np.exp(z) / np.exp(z).sum()
        best = int(np.argmax(p))
        margin = float(p[best])
        prob = 1.0 / (
            1.0 + np.exp(-(self.calib_a * np.log(margin / max(1e-9, 1 - margin)) + self.calib_b))
        )
        return best, float(prob)

    def to_json(self) -> dict[str, object]:
        return {
            "version": self.version,
            "features": list(FEATURES),
            "weights": [round(float(w), 6) for w in self.weights],
            "calibration": {"a": self.calib_a, "b": self.calib_b},
        }

    @classmethod
    def from_json(cls, data: dict[str, Any]) -> RankerModel:
        if data["features"] != list(FEATURES):
            raise ValueError("feature layout changed; retrain the model")
        cal = data.get("calibration", {})
        return cls(
            np.asarray(data["weights"], dtype=np.float64),
            cal.get("a", 1.0),
            cal.get("b", 0.0),
            data["version"],
        )

    def save(self, path: Path) -> None:
        path.write_text(json.dumps(self.to_json(), indent=1))


def train(groups: list[tuple[FloatArray, FloatArray]], l2: float = 0.05) -> FloatArray:
    """Listwise softmax over each (field, document) group; ``labels`` mark correct candidates."""
    dim = len(FEATURES)
    usable = [
        (m.astype(np.float64), y.astype(np.float64))
        for m, y in groups
        if m.shape[0] and y.sum() > 0
    ]

    def loss(w: Vector) -> tuple[float, FloatArray]:
        total, grad = 0.0, np.zeros(dim)
        for m, y in usable:
            s = m @ w
            s -= s.max()
            p = np.exp(s) / np.exp(s).sum()
            target = y / y.sum()
            total -= float((target * np.log(p + 1e-12)).sum())
            grad += m.T @ (p - target)
        n = max(1, len(usable))
        return total / n + l2 * float(w @ w), grad / n + 2 * l2 * w

    x0: Vector = np.zeros(dim, dtype=np.float64)
    res = minimize(loss, x0, jac=True, method="L-BFGS-B", options={"maxiter": 500})  # type: ignore[call-overload]  # stubs miss jac=True + tuple
    return np.asarray(res.x, dtype=np.float64)


def fit_platt(margins: list[float], correct: list[bool]) -> tuple[float, float]:
    """Logistic fit of correctness on the log-odds of the softmax margin."""
    if len(set(correct)) < 2:  # noqa: PLR2004 - both outcomes needed to fit a slope
        return 1.0, 0.0
    x: FloatArray = np.log(
        np.clip(margins, 1e-6, 1 - 1e-6) / (1 - np.clip(margins, 1e-6, 1 - 1e-6))
    )
    y = np.asarray(correct, dtype=np.float64)

    def loss(ab: Vector) -> float:
        z = ab[0] * x + ab[1]
        return float(np.mean(np.logaddexp(0, z) - y * z)) + 1e-3 * float(ab @ ab)

    start: Vector = np.array([1.0, 0.0], dtype=np.float64)
    res = minimize(loss, start, method="L-BFGS-B")  # type: ignore[call-overload]  # stubs widen method
    return float(res.x[0]), float(res.x[1])


def threshold_for_precision(probs: list[float], correct: list[bool], target: float) -> float:
    """Smallest probability threshold whose accepted set reaches ``target`` precision."""
    pairs = sorted(zip(probs, correct, strict=True), reverse=True)
    best = 1.01
    hits = 0
    for i, (p, ok) in enumerate(pairs, 1):
        hits += ok
        if hits / i >= target:
            best = p
    return best
