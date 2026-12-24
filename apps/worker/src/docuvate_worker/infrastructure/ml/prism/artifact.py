# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Versioned Prism weight artifacts: JSON only (no pickle), checksummed and strictly validated."""

from __future__ import annotations

import hashlib
import json
import os
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np

from docuvate_worker.domain.representation.constants import (
    EMBEDDING_DIM,
    ENCODER_HF_REVISION,
    ENCODER_ID,
)

from .features import DIRECT_FEATURES, RELATION_FEATURES, Array
from .fusion import FusionModel
from .fusion_artifact import fusion_from_json

SCHEMA_VERSION = 1
KIND = "prism-ranker"
PATH_FEATURES = {"direct": DIRECT_FEATURES, "relation": RELATION_FEATURES}
#: Test fixtures use this encoder; it is rejected unless fixtures are explicitly allowed.
FIXTURE_ENCODER_ID = "fixture-hash-384"
_ID = re.compile(r"^[a-z0-9][a-z0-9._-]{0,63}$")
_MAX_FILE_BYTES = 2_000_000


class ArtifactError(ValueError):
    """The artifact is unusable; the message is safe to show to an administrator."""


def encoder_space_id() -> str:
    """Identity of the shared embedding space; equal dimensions alone do not make spaces equal."""
    return f"{ENCODER_ID}@{ENCODER_HF_REVISION[:12]}/int8/mean/l2/e5-prefixes"


@dataclass(frozen=True)
class PathModel:
    mean: Array
    std: Array
    #: One weight per feature, then the NULL weight.
    weights: Array
    calib_a: float
    calib_b: float
    accept: float | None
    review: float

    def calibrate(self, probability: float) -> float:
        p = min(max(probability, 1e-9), 1 - 1e-9)
        z = self.calib_a * float(np.log(p / (1 - p))) + self.calib_b
        return float(1.0 / (1.0 + np.exp(-max(min(z, 50.0), -50.0))))


@dataclass(frozen=True)
class PrismArtifact:
    artifact_id: str
    digest: str
    encoder_id: str
    paths: dict[str, PathModel]
    license_commercial_use: str
    release_status: str
    fixture: bool
    #: Set when the artifact carries the fusion network instead of the two linear paths.
    fusion: FusionModel | None = None

    def modes(self) -> set[str]:
        return {*self.paths, *(["fusion"] if self.fusion else [])}

    def descriptor(self) -> dict[str, Any]:
        return {
            "artifactId": self.artifact_id,
            "digest": self.digest,
            "paths": sorted(self.modes()),
            "encoderId": self.encoder_id,
            "licenseCommercialUse": self.license_commercial_use,
            "releaseStatus": self.release_status,
            "fixture": self.fixture,
            "calibrated": all(p.accept is not None for p in self.paths.values())
            and (self.fusion is None or self.fusion.accept is not None),
        }


def fixtures_allowed() -> bool:
    return os.environ.get("DOCUVATE_PRISM_ALLOW_FIXTURES", "").strip() == "1"


def artifact_root() -> Path:
    raw = os.environ.get("DOCUVATE_PRISM_ARTIFACT_DIR", "").strip()
    return Path(raw) if raw else Path(__file__).resolve().parents[5] / "models" / "prism"


def _read(path: Path) -> bytes:
    if not path.is_file():
        raise ArtifactError(f"missing file {path.name}")
    if path.stat().st_size > _MAX_FILE_BYTES:
        raise ArtifactError(f"{path.name} is larger than {_MAX_FILE_BYTES} bytes")
    return path.read_bytes()


def _vector(data: dict[str, Any], key: str, length: int) -> Array:
    value = np.asarray(data.get(key), dtype=np.float64)
    if value.shape != (length,) or not np.isfinite(value).all():
        raise ArtifactError(f"{key} must hold {length} finite numbers")
    return value


def _path_model(name: str, data: dict[str, Any], calibration: dict[str, Any]) -> PathModel:
    features = PATH_FEATURES[name]
    if data.get("features") != list(features):
        raise ArtifactError(f"{name}: feature layout differs from this worker; retrain")
    n = len(features)
    std = _vector(data, "std", n)
    if (std <= 0).any():
        raise ArtifactError(f"{name}: std must be positive")
    accept = calibration.get("accept")
    numbers = [calibration.get("a", 1.0), calibration.get("b", 0.0), calibration.get("review", 0.0)]
    if accept is not None:
        numbers.append(accept)
    if not all(isinstance(v, (int, float)) and np.isfinite(v) for v in numbers):
        raise ArtifactError(f"{name}: calibration values must be finite numbers")
    return PathModel(
        mean=_vector(data, "mean", n),
        std=std,
        weights=_vector(data, "weights", n + 1),
        calib_a=float(numbers[0]),
        calib_b=float(numbers[1]),
        review=float(numbers[2]),
        accept=None if accept is None else float(accept),
    )


def _parse_artifact(directory: Path) -> PrismArtifact:
    manifest_bytes = _read(directory / "manifest.json")
    manifest = json.loads(manifest_bytes)
    if manifest.get("schemaVersion") != SCHEMA_VERSION or manifest.get("kind") != KIND:
        raise ArtifactError("unsupported manifest version or kind")
    artifact_id = str(manifest.get("artifactId", ""))
    if not _ID.match(artifact_id) or artifact_id != directory.name:
        raise ArtifactError("artifactId must equal the directory name")
    weights_bytes = _read(directory / "weights.json")
    if hashlib.sha256(weights_bytes).hexdigest() != manifest.get("weightsSha256"):
        raise ArtifactError("weights.json does not match the manifest checksum")
    fixture = manifest.get("fixture") is True
    encoder = manifest.get("encoder") or {}
    encoder_id = str(encoder.get("spaceId", ""))
    if encoder.get("dim") != EMBEDDING_DIM:
        raise ArtifactError(f"encoder dimension must be {EMBEDDING_DIM}")
    known = encoder_id == encoder_space_id()
    if not known and not (fixture and encoder_id == FIXTURE_ENCODER_ID):
        raise ArtifactError("trained for another embedding space")
    if fixture and not fixtures_allowed():
        raise ArtifactError("test fixture; not usable in this environment")
    weights = json.loads(weights_bytes)
    calibration = manifest.get("calibration") or {}
    names = [n for n in ("direct", "relation") if n in weights]
    fusion = (
        fusion_from_json(weights["fusion"], calibration.get("fusion") or {})
        if "fusion" in weights
        else None
    )
    if not names and fusion is None:
        raise ArtifactError("no ranking path in weights.json")
    return PrismArtifact(
        artifact_id=artifact_id,
        digest=hashlib.sha256(manifest_bytes).hexdigest(),
        encoder_id=encoder_id,
        paths={n: _path_model(n, weights[n], calibration.get(n) or {}) for n in names},
        license_commercial_use=str(
            (manifest.get("license") or {}).get("commercialUse", "unverified")
        ),
        release_status=str((manifest.get("release") or {}).get("status", "not_approved")),
        fixture=fixture,
        fusion=fusion,
    )


def load_artifact(directory: Path) -> PrismArtifact:
    """Read and validate one artifact directory (manifest.json + weights.json)."""
    try:
        return _parse_artifact(directory)
    except (OSError, ValueError, TypeError, AttributeError, KeyError) as error:
        known = isinstance(error, ArtifactError)
        reason = str(error) if known else f"unreadable artifact: {type(error).__name__}"
        raise ArtifactError(reason) from error


_cache: dict[tuple[str, str], PrismArtifact] = {}


def resolve_artifact(artifact_id: str, digest: str) -> PrismArtifact:
    """The exact pinned revision, or an error. Never substitutes another artifact."""
    cached = _cache.get((artifact_id, digest))
    if cached is not None and (not cached.fixture or fixtures_allowed()):
        return cached
    if not _ID.match(artifact_id):
        raise ArtifactError("invalid artifact id")
    artifact = load_artifact(artifact_root() / artifact_id)
    if artifact.digest != digest:
        raise ArtifactError("installed artifact differs from the pinned revision")
    _cache[(artifact_id, digest)] = artifact
    return artifact


def installed_artifacts() -> tuple[list[PrismArtifact], list[dict[str, str]]]:
    root = artifact_root()
    ready: list[PrismArtifact] = []
    broken: list[dict[str, str]] = []
    if root.is_dir():
        for directory in sorted(p for p in root.iterdir() if p.is_dir()):
            try:
                ready.append(load_artifact(directory))
            except ArtifactError as error:
                broken.append({"artifactId": directory.name, "reason": str(error)})
    return ready, broken
