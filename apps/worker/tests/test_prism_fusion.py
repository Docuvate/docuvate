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
from docuvate_worker.infrastructure.ml.prism.matching import match_fields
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
    with pytest.raises(ValueError, match="does not have"):
        fusion_artifact.fusion_from_json(weights["fusion"], calibration)


def test_older_models_are_not_offered_parts_of_sentences() -> None:
    line = [Block("Der Mieter Karl Brandt zahlt an die Hausverwaltung Nord", 0.1, 0.1, 0.8)]
    assert "Karl Brandt" not in {o.text.strip() for o in options_from_blocks(line)}
    inner = [o for o in options_from_blocks(line, inner=True) if o.inner]
    assert "Hausverwaltung Nord" in {o.text for o in inner}


def test_column_head_is_found_past_the_values_in_between() -> None:
    table = [
        Block("This Pay", 0.4, 0.1, 0.1),
        Block("YTD", 0.7, 0.1, 0.1),
        *(Block(v, 0.4, y, 0.1) for v, y in (("10,00", 0.13), ("20,00", 0.16))),
        *(Block(v, 0.7, y, 0.1) for v, y in (("30,00", 0.13), ("40,00", 0.16))),
    ]
    heads = {o.text: o.head for o in options_from_blocks(table) if o.kind == "currency"}
    assert heads == {"10,00": "This Pay", "20,00": "This Pay", "30,00": "YTD", "40,00": "YTD"}


def test_net_tax_and_total_are_recognised_as_a_sum() -> None:
    rows = [("Netto", "100,00"), ("Steuer", "19,00"), ("Gesamt", "119,00"), ("Anzahlung", "7,77")]
    blocks = [
        b
        for i, (name, value) in enumerate(rows)
        for b in (Block(name, 0.1, 0.1 + i / 20), Block(value, 0.4, 0.1 + i / 20))
    ]
    page = fusion.describe(options_from_blocks(blocks))

    def marked(feature: str) -> set[str]:
        column = page.static[:, fusion.STATIC_FEATURES.index(feature)]
        return {o.text for o, v in zip(page.options, column, strict=True) if v}

    assert marked("tax_base") == {"100,00"}
    assert marked("tax_part") == {"19,00"}
    assert marked("tax_total") == marked("sum_total") == {"119,00"}
    assert {"Netto", "Steuer", "Gesamt"} <= marked("caption")


def test_two_fields_do_not_take_the_same_value_unless_they_mean_the_same() -> None:
    logits = [np.array([4.0, 1.0]), np.array([3.0, 2.0])]
    rows = [np.array([0, 1]), np.array([0, 1])]
    apart = match_fields(logits, rows, 2, np.ones((2, 2), dtype=bool))
    assert [int(np.argmax(s)) for s in apart] == [0, 1]
    shared = match_fields(logits, rows, 2, np.zeros((2, 2), dtype=bool))
    assert [int(np.argmax(s)) for s in shared] == [0, 0]
    np.testing.assert_allclose(shared[0], logits[0])


def test_matching_agrees_with_counting_all_matchings() -> None:
    rng = np.random.default_rng(3)
    for _ in range(20):
        s = rng.normal(0, 2, (2, 3))
        got = match_fields(list(s), [np.arange(3)] * 2, 3, np.ones((2, 2), dtype=bool))
        w = np.exp(np.c_[s, np.zeros(2)])
        joint = np.outer(w[0], w[1])
        joint[np.arange(3), np.arange(3)] = 0
        exact = joint.sum(1) / joint.sum()
        assert np.abs(fusion.posterior(got[0]) - exact).max() < 0.06


def test_questions_without_an_example_have_their_own_limit() -> None:
    strict = model(first=(1.0, 0.0, None))
    assert ask("Gesamtbetrag", "currency", strict).decision == "review"
    assert strict.decide("Gesamtbetrag", 0.85, examples=1) == "accept"


def test_places_that_print_one_value_share_its_probability() -> None:
    chance = np.array([0.4, 0.35, 0.2], dtype=np.float32)
    np.testing.assert_allclose(fusion.by_value(chance, ["583/13", "a", "583/13"]), [0.6, 0.35, 0.6])


def test_a_number_printed_twice_is_one_answer_and_surer() -> None:
    twice = [*BLOCKS, Block("Rechnungsnummer", 0.1, 0.9), Block("R- 1001", 0.4, 0.9)]
    spec = [FieldDef("f", "Rechnungsnummer", "text", "")]

    def answer(merged: bool):  # noqa: ANN202
        made = artifact(model(merged=merged))
        return service.run_prism(twice, spec, made, "fusion", pages={}).results[0]

    alone, together = answer(False), answer(True)
    assert together.confidence > alone.confidence
    values = ["".join(r.unit.text.split()) for r in together.candidates]
    assert values.count("R-1001") == 1


def test_an_answer_that_fits_the_examples_is_trusted_more() -> None:
    m = model(agree=2.0)
    assert m.calibrate(0.7, 3, agreement=1.0) > m.calibrate(0.7, 3, agreement=0.0)
    assert model().calibrate(0.7, 3, agreement=1.0) == model().calibrate(0.7, 3)


def test_examples_tell_page_and_extent() -> None:
    options = options_from_blocks(BLOCKS, inner=True)
    page = fusion.describe(options)
    number = next(o for o in options if o.text == "R-1001")
    rows = np.flatnonzero(fusion.eligible(options, "text"))
    column = [fusion.FEATURES.index(n) for n in ("ex_whole", "ex_page", "ex_agree")]
    same = fusion.Confirmed.of(number)
    other = replace(same, page=3, inner=not same.inner)
    at = next(i for i, r in enumerate(rows) if options[r] is number)
    fits, _ = fusion.pair_features(page, "Feld", "text", [same], rows)
    differs, _ = fusion.pair_features(page, "Feld", "text", [other], rows)
    np.testing.assert_allclose(fits[at, column], 1, atol=1e-5)
    np.testing.assert_allclose(differs[at, column], 0, atol=1e-5)


@pytest.mark.parametrize("name", ["prism-fusion-1", "prism-fusion-4", "prism-fusion-6"])
def test_shipped_models_load_and_are_not_approved(name: str) -> None:
    root = Path(__file__).parents[1] / "models" / "prism" / name
    loaded = artifacts.load_artifact(root)
    assert loaded.release_status == "not_approved"
    fields = [
        FieldDef("nr", "Rechnungsnummer", "text", ""),
        FieldDef("sum", "Gesamtbetrag", "currency", ""),
    ]
    found = service.run_prism(BLOCKS, fields, loaded, "fusion", pages={}).results
    assert [r.candidates[0].unit.text for r in found] == ["R-1001", "1.234,56 EUR"]
