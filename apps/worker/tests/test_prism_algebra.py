# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Laying pages over each other, and amounts that have to add up."""

from __future__ import annotations

from dataclasses import dataclass, replace
from pathlib import Path

import numpy as np
import pytest

from docuvate_worker.infrastructure.ml.prism.artifact import load_artifact
from docuvate_worker.infrastructure.ml.prism.fusion import (
    FEATURES,
    Confirmed,
    describe,
    eligible,
    pair_features,
    value_key,
)
from docuvate_worker.infrastructure.ml.prism.options import options_from_blocks
from docuvate_worker.infrastructure.ml.prism.registration import (
    anchors_of,
    closeness,
    expect,
)
from docuvate_worker.infrastructure.ml.prism.skew import tilt_of
from docuvate_worker.infrastructure.ml.prism.sums import SumModel, add_up, triples, weigh

MODELS = Path(__file__).resolve().parents[1] / "models" / "prism"


@dataclass
class Block:
    text: str
    x: float
    y: float
    width: float = 0.12
    height: float = 0.012
    page: int = 1


def invoice(rows: int, down: float = 0.0, aside: float = 0.0) -> list[Block]:
    """A head, a table of any length, and a total that stands below the table."""
    out = [Block("Rechnung Stadtwerke", 0.1, 0.1), Block("Leistung", 0.1, 0.3)]
    out += [Block(f"Posten {i}{rows}", 0.1, 0.33 + 0.02 * i) for i in range(rows)]
    y = 0.36 + 0.02 * rows
    out += [Block("Gesamtbetrag", 0.1, y), Block(f"{rows}1,00 EUR", 0.7, y)]
    out += [Block("Bankverbindung", 0.1, y + 0.05)]
    return [Block(b.text, b.x + aside, b.y + down) for b in out]


def total(blocks: list[Block]) -> tuple[int, float, float, float]:
    options = options_from_blocks(blocks)
    o = next(o for o in options if o.kind == "currency")
    return o.page, o.box[0], o.box[1], o.box[2]


@pytest.mark.parametrize(("rows", "down", "aside"), [(3, 0, 0), (12, 0, 0), (3, 0.04, 0.03)])
def test_a_value_is_found_below_a_longer_table_and_on_a_shifted_page(
    rows: int, down: float, aside: float
) -> None:
    old, new = invoice(3), invoice(rows, down, aside)
    found = expect(
        anchors_of(options_from_blocks(old)), anchors_of(options_from_blocks(new)), total(old)
    )
    assert found.place[1:3] == pytest.approx(total(new)[1:3], abs=0.004)
    assert found.evidence > 0.1


def test_pages_without_shared_words_leave_the_place_and_say_so() -> None:
    place = (0, 0.5, 0.5, 0.6)
    found = expect({"a" * 4: (0, 0.1, 0.1, 0.2)}, {"b" * 4: (0, 0.1, 0.1, 0.2)}, place)
    assert found.place == place
    assert found.evidence == 0


def test_the_next_row_and_another_page_are_not_close() -> None:
    found = expect({}, {}, (0, 0.5, 0.5, 0.6))
    # The same end but another start, as with a longer amount; the next row; the next page.
    places = np.array([[0, 0.45, 0.5, 0.6], [0, 0.5, 0.515, 0.6], [1, 0.5, 0.5, 0.6]])
    near = closeness(places, found)
    assert near[0] == pytest.approx(1)
    assert near[1] < 0.3
    assert near[2] == 0


ROWS = np.arange(4)
AMOUNTS = np.array([84.79, 508.76, 423.97, np.nan])


def test_net_tax_and_total_correct_each_other() -> None:
    gross = np.array([0.05, 0.5, 0.4, 0.0, 0.05])
    net = np.array([0.45, 0.1, 0.4, 0.0, 0.05])
    tax = np.array([0.3, 0.5, 0.1, 0.0, 0.1])
    new = weigh([gross, net, tax], [AMOUNTS] * 3, [ROWS] * 3, 0.8)
    assert [int(p[:-1].argmax()) for p in new] == [1, 2, 0]
    for p in new:
        assert p.sum() == pytest.approx(1)
        assert (p >= 0).all()


def test_nothing_changes_where_nothing_adds_up_or_a_field_has_no_amount() -> None:
    p = np.array([0.4, 0.3, 0.2, 0.0, 0.1])
    odd = np.array([1.0, 10.0, 100.0, np.nan])
    for amounts in ([odd] * 3, [AMOUNTS, AMOUNTS, np.full(4, np.nan)]):
        for q in weigh([p, p, p], amounts, [ROWS] * 3, 0.9):
            np.testing.assert_allclose(q, p)


def test_one_place_is_never_two_parts_of_a_sum() -> None:
    twice = np.array([50.0, 100.0, np.nan, np.nan])
    p = np.array([0.5, 0.4, 0.0, 0.0, 0.1])
    for q in weigh([p, p, p], [twice] * 3, [ROWS] * 3, 0.9):
        np.testing.assert_allclose(q, p)


def test_a_field_takes_part_in_one_sum_only_and_the_surest_wins() -> None:
    chance = np.zeros((4, 4, 4))
    chance[0, 1, 2] = chance[0, 2, 1] = 0.6
    chance[0, 1, 3] = chance[0, 3, 1] = 0.9
    assert triples(chance) == [(0, 1, 3, 0.9)]


def test_other_fields_stay_out_of_it() -> None:
    model = SumModel(np.array([5.0, -5.0]), np.array([-5.0, 5.0]), 0.0)
    names = np.array([[1.0, 0.0], [0.0, 1.0], [0.0, 1.0], [0.0, 1.0]])
    p = np.array([0.4, 0.3, 0.2, 0.0, 0.1])
    word = np.full(4, np.nan)
    out = add_up(model, names, [p] * 4, [AMOUNTS, AMOUNTS, AMOUNTS, word], [ROWS] * 4)
    np.testing.assert_allclose(out[3], p)
    assert int(out[0][:-1].argmax()) == 1


def test_the_expected_place_of_an_example_reaches_the_model() -> None:
    old, new = (options_from_blocks(invoice(rows)) for rows in (3, 12))
    page, value = describe(new), next(o for o in old if o.kind == "currency")
    confirmed = [Confirmed.of(value, anchors_of(old))]
    rows = np.flatnonzero(eligible(new, "currency"))
    features, _ = pair_features(page, "Gesamtbetrag", "currency", confirmed, rows)
    best = features[:, FEATURES.index("reg_best")]
    assert best.max() > 0.9
    assert new[rows[int(best.argmax())]].text == "121,00 EUR"


def test_wider_options_hold_names_before_a_caption_and_text_over_two_lines() -> None:
    blocks = [
        Block("Nordlicht Handel AG Invoice No: 12", 0.1, 0.1, 0.4),
        Block("Hauptstr. 5", 0.1, 0.2),
        Block("20095 Hamburg", 0.1, 0.214),
        Block("CAD 39,502.41", 0.7, 0.3),
    ]
    before = {o.text for o in options_from_blocks(blocks, inner=True)}
    found = {o.text: o for o in options_from_blocks(blocks, inner=True, wide=True)}
    assert "Nordlicht Handel AG" not in before
    assert (found["Nordlicht Handel AG"].begins, found["Nordlicht Handel AG"].ends) == (True, False)
    assert found["Hauptstr. 5 20095 Hamburg"].lines == 2
    assert found["CAD 39,502.41"].kind == "currency"
    assert before <= set(found)


def test_a_text_field_may_hold_a_date_only_for_models_trained_that_way() -> None:
    options = options_from_blocks([Block("02.05.2024", 0.1, 0.1)])
    assert not eligible(options, "text").any()
    assert eligible(options, "text", any_form=True).all()


def test_typical_values_tell_the_form_of_a_value() -> None:
    options = options_from_blocks([Block("RE-2026-0412", 0.1, 0.1), Block("Musterstadt", 0.5, 0.1)])
    rows = np.arange(len(options))
    features, _ = pair_features(describe(options), "Nummer", "text", [], rows, "", ["AB-1999-7731"])
    form = features[:, FEATURES.index("typical_shape")]
    texts = [o.text for o in options]
    assert form[texts.index("RE-2026-0412")] > form[texts.index("Musterstadt")] + 0.5


def test_one_day_and_one_amount_are_one_value_however_written() -> None:
    texts = ["04/10/2017", "2017-10-04", "CHF 9'195.00", "9195.00 CHF"]
    options = options_from_blocks([Block(t, 0.1, 0.1 * (i + 1)) for i, t in enumerate(texts)])
    keys = {o.text: value_key(o) for o in options if o.kind in ("date", "currency")}
    assert keys["04/10/2017"] == keys["2017-10-04"]
    assert len({k for t, k in keys.items() if "195" in t}) == 1


def test_parts_of_a_sentence_need_an_example_to_be_likely() -> None:
    shipped = load_artifact(MODELS / "prism-fusion-6").fusion
    assert shipped is not None
    assert shipped.first_prior is not None
    features = np.zeros((2, len(FEATURES)), dtype=np.float32)
    for kind in ("begins", "ends"):
        features[:, FEATURES.index(kind)] = 1
    features[1, FEATURES.index("inner")] = 1
    whole, part = shipped.without_example(np.ones(2, dtype=np.float32), features)
    assert whole > part


def test_a_slanted_page_is_read_straight_and_answers_keep_their_place() -> None:
    rows = [("Netto", "100,00"), ("Steuer", "19,00"), ("Summe", "119,00"), ("Konto", "4711")]
    straight = [
        Block(t, x, 0.1 + 0.03 * i)
        for i, row in enumerate(rows)
        for x, t in zip((0.1, 0.8), row, strict=True)
    ]
    slope = 0.03
    slanted = [replace(b, y=b.y + slope * (b.x + b.width / 2 - 0.5)) for b in straight]
    assert not tilt_of(straight).slopes
    tilt = tilt_of(slanted)
    assert abs(tilt.slopes[0] - slope) < 0.002
    level = tilt.level(slanted)
    assert abs(level[0].y - level[1].y) < 0.002
    box = (0.1, 0.2, 0.3, 0.21)
    np.testing.assert_allclose(tilt.back(0, tilt.there(0, box)), box)


def test_an_amount_without_separators_is_offered_whole() -> None:
    texts = {o.text for o in options_from_blocks([Block("1644,76 EUR", 0.1, 0.1)], True, True)}
    assert "1644,76 EUR" in texts
    assert not any(t.startswith("644,76") for t in texts)
