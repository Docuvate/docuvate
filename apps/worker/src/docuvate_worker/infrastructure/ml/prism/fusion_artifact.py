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

from .fusion import (
    F32,
    FEATURES,
    FIRST_MATCHES,
    HASH_DIM,
    MATCHES,
    NULL_FEATURES,
    PRIOR_KINDS,
    FusionModel,
)
from .sums import SumModel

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


def _names(given: object, known: tuple[str, ...]) -> tuple[str, ...]:
    """Input names of a model. Every one must be known here, once, in this worker's order."""
    if not isinstance(given, list) or not given or [n for n in known if n in given] != given:
        raise ValueError("fusion: model needs inputs this worker does not have")
    return tuple(given)


def _finite(values: list[object]) -> None:
    if not all(isinstance(v, (int, float)) and np.isfinite(v) for v in values):
        raise ValueError("fusion: calibration values must be finite numbers")


def _limits(data: dict[str, Any]) -> tuple[float, float, float | None]:
    """Scale, shift and acceptance limit of a calibration."""
    a, b, accept = data.get("a", 1.0), data.get("b", 0.0), data.get("accept")
    _finite([a, b, accept or 0.0])
    return float(a), float(b), None if accept is None else float(accept)


def _prior(given: object) -> tuple[float, ...] | None:
    if given is None:
        return None
    if not isinstance(given, list) or len(given) != len(PRIOR_KINDS) + 2:
        raise ValueError("fusion: prior has an unexpected size")
    _finite(given)
    return tuple(float(v) for v in given)


def _sums(data: dict[str, Any] | None, views: dict[str, dict[str, F32]]) -> SumModel | None:
    if data is None:
        return None
    if "grams" not in views:
        raise ValueError("fusion: sums need the names of the fields")
    rank = (views["grams"]["query"].shape[1],)
    total, part = _array(data, "total", rank), _array(data, "part", rank)
    _finite([data.get("bias")])
    return SumModel(total.astype(np.float64), part.astype(np.float64), float(data["bias"]))


def fusion_to_json(model: FusionModel) -> dict[str, Any]:
    def plain(a: F32) -> object:
        return np.round(a.astype(np.float64), 6).tolist()

    return {
        "features": list(model.features),
        "nullFeatures": list(model.null_features),
        "matches": list(model.match_names),
        "mean": plain(model.mean),
        "std": plain(model.std),
        "views": {v: {k: _pack(m) for k, m in w.items()} for v, w in model.views.items()},
        "hidden": plain(model.hidden),
        "hiddenBias": plain(model.hidden_bias),
        "out": plain(model.out),
        "null": plain(model.null),
        "names": list(model.names),
        "joint": model.joint,
        "merged": model.merged,
        "wide": model.wide,
        "firstPrior": None if model.first_prior is None else list(model.first_prior),
        "sums": None
        if model.sums is None
        else {
            "total": np.round(model.sums.total, 5).tolist(),
            "part": np.round(model.sums.part, 5).tolist(),
            "bias": model.sums.bias,
        },
    }


def fusion_from_json(data: dict[str, Any], calibration: dict[str, Any]) -> FusionModel:
    features = _names(data.get("features"), FEATURES)
    null_features = _names(data.get("nullFeatures"), NULL_FEATURES)
    matches = _names(data.get("matches", list(FIRST_MATCHES)), MATCHES)
    views = {
        name: {k: _unpack(packed[k], VIEWS[name]) for k in _MATRICES}
        for name, packed in data["views"].items()
    }
    if not views:
        raise ValueError("fusion: no embedding view")
    n, width = len(features), len(data["hiddenBias"])
    if not 0 < width <= _MAX_SIDE:
        raise ValueError("fusion: hidden layer has an unexpected size")
    std = _array(data, "std", (n,))
    if (std <= 0).any():
        raise ValueError("fusion: std must be positive")
    first = calibration.get("withoutExamples")
    a, b, accept = _limits(calibration)
    stricter, review = calibration.get("acceptUnfamiliar"), calibration.get("review", 0.0)
    agree = calibration.get("agree", 0.0)
    _finite([stricter or 0.0, review, agree])
    return FusionModel(
        mean=_array(data, "mean", (n,)),
        std=std,
        views=views,
        hidden=_array(data, "hidden", (n + len(matches) * len(views), width)),
        hidden_bias=_array(data, "hiddenBias", (width,)),
        out=_array(data, "out", (width,)),
        null=_array(data, "null", (len(null_features),)),
        calib_a=a,
        calib_b=b,
        accept=accept,
        review=float(review),
        names=tuple(str(n) for n in data.get("names", [])),
        accept_unfamiliar=None if stricter is None else float(stricter),
        features=features,
        null_features=null_features,
        match_names=matches,
        joint=data.get("joint") is True,
        merged=data.get("merged") is True,
        wide=data.get("wide") is True,
        first_prior=_prior(data.get("firstPrior")),
        first=None if first is None else _limits(first),
        agree=float(agree),
        sums=_sums(data.get("sums"), views),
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
