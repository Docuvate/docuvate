# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Prism's fusion path: options, acceptance rule, examples, artifact round trip."""

from __future__ import annotations

import json
from dataclasses import dataclass, replace
from pathlib import Path

import numpy as np
import pytest

from docuvate_worker.infrastructure.ml.prism import artifact as artifacts
from docuvate_worker.infrastructure.ml.prism import fusion, fusion_artifact, service
from docuvate_worker.infrastructure.ml.prism.options import options_from_blocks
from docuvate_worker.infrastructure.ml.schema_fields.features import FieldDef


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
    Block("Steueranteil", 0.1, 0.6),
    Block("197,11 EUR", 0.4, 0.6),
]


def model(**changes: object) -> fusion.FusionModel:
    """Hand-made weights: the label to the left decides, a confirmed example decides more."""
    n = len(fusion.FEATURES)
    hidden = np.zeros((n + len(fusion.MATCHES), 2), dtype=np.float32)
    hidden[fusion.FEATURES.index("lex_left"), 0] = 8
    hidden[fusion.FEATURES.index("ex_context"), 1] = 20
    null = np.zeros(len(fusion.NULL_FEATURES), dtype=np.float32)
    null[0] = 3
    empty = np.zeros((fusion.HASH_DIM, 2), dtype=np.float32)
    made = fusion.FusionModel(
        mean=np.zeros(n, dtype=np.float32),
        std=np.ones(n, dtype=np.float32),
        views={"grams": dict.fromkeys(("query", "context", "query_value", "value"), empty)},
        hidden=hidden,
        hidden_bias=np.zeros(2, dtype=np.float32),
        out=np.ones(2, dtype=np.float32),
        null=null,
        calib_a=1.0,
        calib_b=0.0,
        accept=0.8,
        review=0.3,
        names=("Gesamtbetrag", "Rechnungsnummer"),
        accept_unfamiliar=0.9,
    )
    return replace(made, **changes)  # type: ignore[arg-type]


def artifact(m: fusion.FusionModel) -> artifacts.PrismArtifact:
    return artifacts.PrismArtifact("t", "d", "e", {}, "verified", "not_approved", False, m)


def ask(label: str, kind: str, m: fusion.FusionModel | None = None, **more: object):  # noqa: ANN201
    run = service.run_prism(
        BLOCKS,
        [FieldDef("f", label, kind, "")],
        artifact(m or model()),
        "fusion",
        pages={},
        **more,  # type: ignore[arg-type]
    )
    return run.results[0]


@pytest.mark.parametrize(
    ("text", "kind", "value"),
    [
        ("Fällig 31/12/2025", "date", "31/12/2025"),
        ("Pay date 14 Jun 2021", "date", "14 Jun 2021"),
        ("am 3. Februar 2026 fällig", "date", "3. Februar 2026"),
        ("Summe 1644,76 EUR", "currency", "1644,76 EUR"),
        ("Total Rp 45.000", "currency", "Rp 45.000"),
        ("Verbrauch: 3729 kWh", "number", "3729 kWh"),
        ("Name: Mia Seidler", "text", "Mia Seidler"),
    ],
)
def test_common_formats_become_options(text: str, kind: str, value: str) -> None:
    found = [(o.kind, o.text) for o in options_from_blocks([Block(text, 0.1, 0.1, 0.5)])]
    assert (kind, value) in found


def test_label_is_the_nearest_words_to_the_left_and_not_a_value_in_between() -> None:
    row = [
        Block("Netto", 0.1, 0.1, 0.05),
        Block("99,00", 0.4, 0.1, 0.05),
        Block("7,00", 0.7, 0.1, 0.04),
    ]
    lefts = {o.text: o.left for o in options_from_blocks(row) if o.kind == "currency"}
    assert lefts == {"99,00": "Netto", "7,00": "Netto"}


def test_known_field_is_accepted_with_its_box() -> None:
    result = ask("Gesamtbetrag", "currency")
    assert (result.decision, result.best.unit.text) == ("accept", "1.234,56 EUR")
    assert result.best.unit.box[0] == pytest.approx(0.4)


def test_unknown_name_is_never_accepted_without_an_example() -> None:
    assert ask("Steueranteil", "currency").decision == "review"


def test_confirmed_example_leads_an_unknown_name_to_its_value() -> None:
    other = [Block("Steueranteil", 0.1, 0.3), Block("5,00 EUR", 0.4, 0.3)]
    example = service.Example("f", "5,00 EUR", other, 0, (0.4, 0.3, 0.55, 0.32))
    result = ask("Mein Feld", "currency", examples=[example])
    assert (result.decision, result.best.unit.text) == ("accept", "197,11 EUR")
    assert result.examples_used == 1
    without_mark = replace(example, value="5,00")
    assert ask("Mein Feld", "currency", examples=[without_mark]).examples_used == 1
    moved = replace(example, box=(0.8, 0.8, 0.9, 0.9))
    assert ask("Mein Feld", "currency", examples=[moved]).examples_used == 0


def test_without_a_measured_limit_nothing_is_accepted() -> None:
    assert ask("Gesamtbetrag", "currency", model(accept=None)).decision == "review"


def test_missing_value_and_missing_type_are_reported_as_none() -> None:
    assert ask("Gesamtbetrag", "date").reason == "no_option_of_this_type"
    assert ask("Kilometerstand", "currency").best is None


def test_artifact_round_trip_and_broken_weights(tmp_path: Path) -> None:
    calibration = {"a": 1.0, "b": 0.0, "accept": 0.8, "review": 0.3, "acceptUnfamiliar": 0.9}
    path = fusion_artifact.write_fusion(
        tmp_path / "toy", "toy", model(), calibration, {}, {"commercialUse": "verified"}
    )
    loaded = artifacts.load_artifact(path)
    assert loaded.modes() == {"fusion"}
    assert loaded.release_status == "not_approved"
    assert loaded.descriptor()["calibrated"] is True
    assert loaded.fusion is not None
    assert loaded.fusion.names == model().names
    weights = json.loads((path / "weights.json").read_text())
    weights["fusion"]["features"] = ["other"]
    with pytest.raises(ValueError, match="feature layout"):
        fusion_artifact.fusion_from_json(weights["fusion"], calibration)
