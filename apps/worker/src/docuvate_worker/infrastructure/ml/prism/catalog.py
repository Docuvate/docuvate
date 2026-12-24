# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""The implementations this worker actually ships, and the plan it accepts for a call."""

from __future__ import annotations

import json
from typing import Any

from docuvate_worker.infrastructure.ml.schema_fields.service import MODEL_PATH

from .artifact import (
    ArtifactError,
    PrismArtifact,
    encoder_space_id,
    installed_artifacts,
    resolve_artifact,
)
from .service import Mode

LEGACY_SCHEMA_RANKER = "legacy.schema-fields"
PRISM_RANKERS: dict[str, Mode] = {
    "prism.direct": "direct",
    "prism.relation": "relation",
    "prism.dual": "dual",
    "prism.fusion": "fusion",
}
PRISM_REVISION = "1"


class PlanError(ValueError):
    """The pinned plan cannot run here. The message is safe to show."""


def _legacy_revision() -> str:
    try:
        return str(json.loads(MODEL_PATH.read_text())["version"])
    except (OSError, ValueError, KeyError):
        return "unavailable"


def worker_catalog() -> dict[str, Any]:
    ready, broken = installed_artifacts()
    rankers: list[dict[str, Any]] = [
        {
            "implementationId": LEGACY_SCHEMA_RANKER,
            "revision": _legacy_revision(),
            "artifacts": [],
            "needsArtifact": False,
        }
    ]
    for implementation, mode in PRISM_RANKERS.items():
        needed = {"direct", "relation"} if mode == "dual" else {mode}
        rankers.append(
            {
                "implementationId": implementation,
                "revision": PRISM_REVISION,
                "needsArtifact": True,
                "artifacts": [a.descriptor() for a in ready if needed <= a.modes()],
            }
        )
    return {
        "encoderSpaceId": encoder_space_id(),
        "schemaFieldRankers": rankers,
        "brokenArtifacts": broken,
    }


def resolve_ranker(
    implementation_id: str, artifact_id: str | None, digest: str | None, space_id: str | None
) -> tuple[Mode, PrismArtifact] | None:
    """None means the incumbent ranker. Anything unavailable raises; nothing is substituted."""
    if space_id is not None and space_id != encoder_space_id():
        raise PlanError("the pinned embedding space differs from this worker")
    if implementation_id == LEGACY_SCHEMA_RANKER:
        return None
    mode = PRISM_RANKERS.get(implementation_id)
    if mode is None:
        raise PlanError("unknown schema-field ranker")
    if not artifact_id or not digest:
        raise PlanError("this ranker needs a pinned artifact")
    try:
        return mode, resolve_artifact(artifact_id, digest)
    except ArtifactError as error:
        raise PlanError(str(error)) from error
