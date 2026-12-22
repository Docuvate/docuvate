# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Prism ranker: provenance, limits, artifacts, fitting, corrections and the worker route."""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient
from httpx import Response

from docuvate_worker.infrastructure.ml.prism import artifact as artifacts
from docuvate_worker.infrastructure.ml.prism import features, ranker, service, units
from docuvate_worker.infrastructure.ml.prism.encoder import fixture_encode
from docuvate_worker.infrastructure.ml.prism.fit import Group, fit_listwise, write_artifact
from docuvate_worker.infrastructure.ml.schema_fields.features import FieldDef
from docuvate_worker.main import app


@dataclass
class Block:
    text: str
    x: float
    y: float
    width: float = 0.15
    height: float = 0.02
    page: int = 1


BLOCKS = [
    Block("Rechnungsnummer", 0.1, 0.1),
    Block("R-1001", 0.4, 0.1),
    Block("Gesamtbetrag", 0.1, 0.5),
    Block("1.234,56 EUR", 0.4, 0.5),
]
PAGES = {0: (595.0, 842.0)}
FIELDS = [FieldDef("total", "Gesamtbetrag", "currency", "")]


def _head(width: int, favour: int, null: float = -3.0) -> dict:
    weights = [0.0] * (width + 1)
    weights[favour] = 4.0
    weights[-1] = null
    return {"mean": [0.0] * width, "std": [1.0] * width, "weights": weights}


def make_artifact(
    root: Path, artifact_id: str = "toy-1", accept: float | None = 0.1, **manifest: object
) -> artifacts.PrismArtifact:
    calibration = {"a": 1.0, "b": 0.0, "accept": accept, "review": 0.0}
    directory = write_artifact(
        root,
        artifact_id,
        {
            "direct": _head(len(features.DIRECT_FEATURES), 0),
            "relation": _head(len(features.RELATION_FEATURES), 6),
        },
        encoder_space=artifacts.FIXTURE_ENCODER_ID,
        calibration={"direct": calibration, "relation": calibration},
        license_info={"data": "synthetic", "commercialUse": "verified"},
        provenance={"test": True},
        fixture=True,
    )
    if manifest:
        data = json.loads((directory / "manifest.json").read_text())
        (directory / "manifest.json").write_text(json.dumps({**data, **manifest}))
    return artifacts.load_artifact(directory)


@pytest.fixture(autouse=True)
def fixtures_allowed(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Path:
    root = tmp_path / "prism"
    root.mkdir()
    monkeypatch.setenv("DOCUVATE_PRISM_ALLOW_FIXTURES", "1")
    monkeypatch.setenv("DOCUVATE_PRISM_ARTIFACT_DIR", str(root))
    monkeypatch.setenv("WORKER_SECRET", "s")
    artifacts._cache.clear()
    return root


def run(
    artifact: artifacts.PrismArtifact, mode: service.Mode = "direct", **kwargs: object
) -> service.PrismRun:
    return service.run_prism(
        BLOCKS, FIELDS, artifact, mode, pages=PAGES, encode=fixture_encode, **kwargs
    )


@pytest.mark.parametrize("mode", ["direct", "relation", "dual"])
def test_every_answer_names_a_source_unit_with_its_box(
    fixtures_allowed: Path, mode: service.Mode
) -> None:
    result = run(make_artifact(fixtures_allowed), mode).results[0]
    source = {u.unit_id: u for u in units.units_from_blocks(BLOCKS)}
    assert result.candidates
    for candidate in result.candidates:
        assert source[candidate.unit.unit_id] == candidate.unit
        assert units.type_compatible(candidate.unit, "currency")


def test_same_input_gives_same_ids_and_order(fixtures_allowed: Path) -> None:
    artifact = make_artifact(fixtures_allowed)
    first, second = run(artifact, "dual"), run(artifact, "dual")
    assert first.results == second.results
    reversed_blocks = units.units_from_blocks(list(reversed(BLOCKS)))
    assert reversed_blocks == units.units_from_blocks(BLOCKS)


def test_missing_page_size_is_reported_and_not_invented(fixtures_allowed: Path) -> None:
    run_ = service.run_prism(
        BLOCKS, FIELDS, make_artifact(fixtures_allowed), "relation", pages={}, encode=fixture_encode
    )
    assert run_.diagnostics["pagesWithoutGeometry"] == 1
    assert run_.results[0].best is None
    assert run_.results[0].decision == "none"


def test_unit_limit_abstains_instead_of_truncating(
    fixtures_allowed: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(service, "MAX_UNITS_PER_DOCUMENT", 3)
    result = run(make_artifact(fixtures_allowed)).results[0]
    assert (result.decision, result.reason) == ("none", "resource_limit")


def test_without_accept_calibration_nothing_is_accepted(fixtures_allowed: Path) -> None:
    result = run(make_artifact(fixtures_allowed, accept=None)).results[0]
    assert result.decision == "review"


def test_confirmed_example_only_reranks_and_needs_review(fixtures_allowed: Path) -> None:
    artifact = make_artifact(fixtures_allowed)
    example = service.Example("total", "1.234,56 EUR", BLOCKS, 0, (0.4, 0.5, 0.55, 0.52), PAGES)
    result = run(artifact, examples=[example]).results[0]
    assert result.examples_used == 1
    assert result.decision != "accept"


def test_example_without_matching_evidence_is_ignored(fixtures_allowed: Path) -> None:
    wrong_box = service.Example("total", "1.234,56 EUR", BLOCKS, 0, (0.0, 0.0, 0.05, 0.05), PAGES)
    result = run(make_artifact(fixtures_allowed), examples=[wrong_box]).results[0]
    assert result.examples_used == 0


def test_bounded_relation_anchors_keep_the_dense_answer(fixtures_allowed: Path) -> None:
    rng = np.random.default_rng(3)
    s = features.unit_norm(rng.normal(size=(900, 16)))
    boxes = np.tile(rng.uniform(0, 0.9, size=(900, 2)), 2) + np.array([0, 0, 0.05, 0.01])
    geometry = features.page_geometry(np.zeros(900, dtype=np.int64), boxes, PAGES)
    ctx = features.direct_context(s, geometry)
    model = make_artifact(fixtures_allowed).paths["relation"]
    query = s[17]
    dense, _ = ranker.relation_posterior(ctx, query, model, dense_limit=10_000)
    bounded, anchors = ranker.relation_posterior(ctx, query, model, dense_limit=512)
    assert anchors == ranker.TOP_ANCHORS
    top = np.argsort(-dense[:-1])[:5]
    assert len(set(top) & set(np.argsort(-bounded[:-1])[:5])) >= 4


def test_corrupt_weights_are_rejected(fixtures_allowed: Path) -> None:
    artifact = make_artifact(fixtures_allowed)
    path = fixtures_allowed / artifact.artifact_id / "weights.json"
    path.write_text(path.read_text() + " ")
    artifacts._cache.clear()
    with pytest.raises(artifacts.ArtifactError, match="checksum"):
        artifacts.resolve_artifact(artifact.artifact_id, artifact.digest)


def test_changed_manifest_does_not_match_the_pinned_digest(fixtures_allowed: Path) -> None:
    artifact = make_artifact(fixtures_allowed)
    manifest = fixtures_allowed / artifact.artifact_id / "manifest.json"
    data = json.loads(manifest.read_text())
    manifest.write_text(json.dumps({**data, "release": {"status": "approved"}}))
    artifacts._cache.clear()
    with pytest.raises(artifacts.ArtifactError):
        artifacts.resolve_artifact(artifact.artifact_id, artifact.digest)


def test_fixture_artifacts_need_the_test_switch(
    fixtures_allowed: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    make_artifact(fixtures_allowed)
    monkeypatch.delenv("DOCUVATE_PRISM_ALLOW_FIXTURES")
    ready, broken = artifacts.installed_artifacts()
    assert not ready
    assert broken[0]["artifactId"] == "toy-1"


def test_fit_learns_the_informative_column_and_null() -> None:
    rng = np.random.default_rng(0)
    groups = []
    for i in range(80):
        rows = rng.normal(size=(6, 2))
        correct = np.zeros(6, dtype=bool)
        if i % 4:
            rows[2, 0] += 4
            correct[2] = True
        groups.append(Group(rows, correct))
    fitted = fit_listwise(groups)
    assert fitted["converged"]
    assert fitted["weights"][0] > abs(fitted["weights"][1]) * 3


def _request(plan: dict | None) -> dict:
    body: dict = {
        "blocks": [
            {
                "page": b.page,
                "block_index": i,
                "x": b.x,
                "y": b.y,
                "width": b.width,
                "height": b.height,
                "text": b.text,
            }
            for i, b in enumerate(BLOCKS)
        ],
        "fields": [{"key": "total", "label": "Gesamtbetrag", "type": "currency"}],
        "pages": [{"page": 1, "width": 595, "height": 842}],
    }
    if plan is not None:
        body["mlPlan"] = plan
    return body


def _post(plan: dict | None) -> Response:
    return TestClient(app).post(
        "/v1/extract/schema-fields", json=_request(plan), headers={"X-Worker-Secret": "s"}
    )


def test_route_legacy_plan_equals_no_plan() -> None:
    without = _post(None).json()
    pinned = _post({"implementationId": "legacy.schema-fields"}).json()
    assert without == pinned
    assert set(without) == {"modelVersion", "fields"}
    assert "decision" not in without["fields"][0]


def test_route_runs_the_pinned_prism_artifact(fixtures_allowed: Path) -> None:
    artifact = make_artifact(fixtures_allowed)
    response = _post(
        {
            "implementationId": "prism.direct",
            "artifactId": artifact.artifact_id,
            "artifactDigest": artifact.digest,
        }
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["implementationId"] == "prism.direct"
    assert body["artifactDigest"] == artifact.digest
    assert body["fields"][0]["decision"] in {"accept", "review", "none"}
    assert body["fields"][0]["candidates"][0]["unitId"]


@pytest.mark.parametrize(
    "plan",
    [
        {"implementationId": "prism.direct", "artifactId": "toy-1", "artifactDigest": "0" * 64},
        {"implementationId": "prism.direct", "artifactId": "nope", "artifactDigest": "0" * 64},
        {"implementationId": "prism.direct"},
        {"implementationId": "something-else"},
        {"implementationId": "legacy.schema-fields", "encoderSpaceId": "another-space"},
    ],
)
def test_route_never_substitutes_an_unavailable_plan(fixtures_allowed: Path, plan: dict) -> None:
    make_artifact(fixtures_allowed)
    response = _post(plan)
    assert response.status_code == 409, response.text
    assert response.json()["detail"]["code"] == "ml_plan_unavailable"


def test_catalog_lists_only_usable_artifacts(fixtures_allowed: Path) -> None:
    artifact = make_artifact(fixtures_allowed)
    catalog = TestClient(app).get("/v1/ml/catalog", headers={"X-Worker-Secret": "s"}).json()
    by_id = {r["implementationId"]: r for r in catalog["schemaFieldRankers"]}
    assert by_id["prism.dual"]["artifacts"][0]["digest"] == artifact.digest
    assert by_id["legacy.schema-fields"]["needsArtifact"] is False
    assert TestClient(app).get("/v1/ml/catalog").status_code in (401, 403)
    assert (
        hashlib.sha256((fixtures_allowed / "toy-1" / "manifest.json").read_bytes()).hexdigest()
        == artifact.digest
    )
