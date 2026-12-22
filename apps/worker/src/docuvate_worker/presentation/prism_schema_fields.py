# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Maps the schema-field request onto Prism and back, keeping the incumbent response shape."""

from __future__ import annotations

from docuvate_worker.infrastructure.ml.prism.artifact import PrismArtifact
from docuvate_worker.infrastructure.ml.prism.service import (
    Example,
    Mode,
    PrismResult,
    run_prism,
)
from docuvate_worker.infrastructure.ml.prism.units import page_sizes
from docuvate_worker.infrastructure.ml.schema_fields.features import FieldDef
from docuvate_worker.presentation.schemas import (
    SchemaFieldCandidate,
    SchemaFieldPage,
    SchemaFieldResult,
    SchemaFieldsExtractRequest,
    SchemaFieldsExtractResponse,
)


def _sizes(pages: list[SchemaFieldPage]) -> dict[int, tuple[float, float]]:
    return page_sizes([p.model_dump() for p in pages])


def _result(result: PrismResult) -> SchemaFieldResult:
    best = result.best
    return SchemaFieldResult(
        key=result.key,
        value=best.unit.text if best else "",
        confidence=round(result.confidence, 4),
        page=best.unit.page + 1 if best else 0,
        bbox=list(best.unit.box) if best else [],
        # Only an accepted decision is a value; everything else is at most a suggestion.
        abstained=result.decision != "accept",
        decision=result.decision,
        reason=result.reason,
        unit_id=best.unit.unit_id if best else None,
        candidates=[
            SchemaFieldCandidate(
                unit_id=c.unit.unit_id,
                value=c.unit.text,
                page=c.unit.page + 1,
                bbox=list(c.unit.box),
                path=c.path,
                score=round(c.score, 6),
            )
            for c in result.candidates
        ],
    )


def extract_with_prism(
    body: SchemaFieldsExtractRequest,
    fields: list[FieldDef],
    implementation_id: str,
    mode: Mode,
    artifact: PrismArtifact,
) -> SchemaFieldsExtractResponse:
    examples = [
        Example(
            c.field_key,
            c.value,
            list(c.blocks),
            c.position.page - 1,
            (c.position.x0, c.position.y0, c.position.x1, c.position.y1),
            _sizes(c.pages),
        )
        for c in body.confirmed
        if c.position is not None
    ]
    run = run_prism(
        list(body.blocks),
        fields,
        artifact,
        mode,
        pages=_sizes(body.pages),
        examples=examples,
    )
    return SchemaFieldsExtractResponse(
        model_version=f"{implementation_id}/{artifact.artifact_id}",
        implementation_id=implementation_id,
        artifact_digest=artifact.digest,
        fields=[_result(r) for r in run.results],
        diagnostics=run.diagnostics,
    )
