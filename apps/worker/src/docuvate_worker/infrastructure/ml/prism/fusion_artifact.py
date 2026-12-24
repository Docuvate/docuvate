# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Fusion weights as JSON: 8-bit projections with one scale per column, everything else in full."""

from __future__ import annotations

import base64
import hashlib
import json
from pathlib import Path
from typing import Any

import numpy as np

from docuvate_worker.domain.representation.constants import EMBEDDING_DIM

from .fusion import F32, FEATURES, HASH_DIM, MATCHES, NULL_FEATURES, FusionModel

VIEWS = {"grams": HASH_DIM, "e5": EMBEDDING_DIM}
_MATRICES = ("query", "context", "query_value", "value")
_MAX_SIDE = 256


def _pack(matrix: F32) -> dict[str, Any]:
    scale = np.maximum(np.abs(matrix).max(0), 1e-9) / 127
    raw = np.round(matrix / scale).astype(np.int8)
    return {
        "shape": list(matrix.shape),
        "scale": [float(s) for s in scale],
        "int8": base64.b64encode(raw.tobytes()).decode(),
    }


def _unpack(data: dict[str, Any], rows: int) -> F32:
    height, width = (int(v) for v in data["shape"])
    raw = np.frombuffer(base64.b64decode(data["int8"], validate=True), dtype=np.int8)
    scale = np.asarray(data["scale"], dtype=np.float32)
    if height != rows or not 0 < width <= _MAX_SIDE or raw.size != height * width:
        raise ValueError("fusion: projection has an unexpected shape")
    if scale.shape != (width,) or not np.isfinite(scale).all():
        raise ValueError("fusion: projection scale is invalid")
    return np.asarray(raw.reshape(height, width) * scale, dtype=np.float32)


def _array(data: dict[str, Any], key: str, shape: tuple[int, ...]) -> F32:
    value = np.asarray(data.get(key), dtype=np.float32)
    if value.shape != shape or not np.isfinite(value).all():
        raise ValueError(f"fusion: {key} must hold {shape} finite numbers")
    return value


def fusion_to_json(model: FusionModel) -> dict[str, Any]:
    def plain(a: F32) -> object:
        return np.round(a.astype(np.float64), 6).tolist()

    return {
        "features": list(FEATURES),
        "nullFeatures": list(NULL_FEATURES),
        "mean": plain(model.mean),
        "std": plain(model.std),
        "views": {v: {k: _pack(m) for k, m in w.items()} for v, w in model.views.items()},
        "hidden": plain(model.hidden),
        "hiddenBias": plain(model.hidden_bias),
        "out": plain(model.out),
        "null": plain(model.null),
        "names": list(model.names),
    }


def fusion_from_json(data: dict[str, Any], calibration: dict[str, Any]) -> FusionModel:
    if data.get("features") != list(FEATURES) or data.get("nullFeatures") != list(NULL_FEATURES):
        raise ValueError("fusion: feature layout differs from this worker; retrain")
    views = {
        name: {k: _unpack(packed[k], VIEWS[name]) for k in _MATRICES}
        for name, packed in data["views"].items()
    }
    if not views:
        raise ValueError("fusion: no embedding view")
    n, width = len(FEATURES), len(data["hiddenBias"])
    if not 0 < width <= _MAX_SIDE:
        raise ValueError("fusion: hidden layer has an unexpected size")
    std = _array(data, "std", (n,))
    if (std <= 0).any():
        raise ValueError("fusion: std must be positive")
    accept = calibration.get("accept")
    stricter = calibration.get("acceptUnfamiliar")
    numbers = [calibration.get("a", 1.0), calibration.get("b", 0.0), calibration.get("review", 0.0)]
    if not all(
        isinstance(v, (int, float)) and np.isfinite(v)
        for v in [*numbers, accept or 0.0, stricter or 0.0]
    ):
        raise ValueError("fusion: calibration values must be finite numbers")
    return FusionModel(
        mean=_array(data, "mean", (n,)),
        std=std,
        views=views,
        hidden=_array(data, "hidden", (n + len(MATCHES) * len(views), width)),
        hidden_bias=_array(data, "hiddenBias", (width,)),
        out=_array(data, "out", (width,)),
        null=_array(data, "null", (len(NULL_FEATURES),)),
        calib_a=float(numbers[0]),
        calib_b=float(numbers[1]),
        accept=None if accept is None else float(accept),
        review=float(numbers[2]),
        names=tuple(str(n) for n in data.get("names", [])),
        accept_unfamiliar=None if stricter is None else float(stricter),
    )


def write_fusion(
    directory: Path,
    artifact_id: str,
    model: FusionModel,
    calibration: dict[str, Any],
    provenance: dict[str, Any],
    license_info: dict[str, str],
) -> Path:
    """Write manifest.json + weights.json. Release status always starts as not approved."""
    from .artifact import KIND, SCHEMA_VERSION, encoder_space_id  # noqa: PLC0415 - circular

    directory.mkdir(parents=True, exist_ok=True)
    weights = json.dumps({"fusion": fusion_to_json(model)}, allow_nan=False).encode()
    manifest = {
        "schemaVersion": SCHEMA_VERSION,
        "kind": KIND,
        "artifactId": artifact_id,
        "encoder": {"spaceId": encoder_space_id(), "dim": EMBEDDING_DIM},
        "weightsSha256": hashlib.sha256(weights).hexdigest(),
        "calibration": {"fusion": calibration},
        "license": license_info,
        "release": {"status": "not_approved"},
        "provenance": provenance,
        "fixture": False,
    }
    (directory / "weights.json").write_bytes(weights)
    (directory / "manifest.json").write_text(json.dumps(manifest, indent=1, allow_nan=False))
    return directory
