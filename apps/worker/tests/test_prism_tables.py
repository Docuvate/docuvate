# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Tables without drawn lines: roles of lines, columns, photographed pages, model file."""

from __future__ import annotations

import json
import time
from dataclasses import dataclass

import numpy as np
import pytest

from docuvate_worker.infrastructure.ml.prism import tables


@dataclass
class Block:
    text: str
    x: float
    y: float
    width: float
    height: float = 0.012
    page: int = 1


def words(y: float, *parts: tuple[float, str], page: int = 1) -> list[Block]:
    return [Block(t, x, y, 0.009 * len(t), page=page) for x, t in parts]


def right(end: float, text: str) -> tuple[float, str]:
    return end - 0.009 * len(text), text


ITEMS = [
    ("Wartung der Heizung im Keller", "2", "1.250,00", "2.500,00"),
    ("Filter", "10", "4,90", "49,00"),
    ("Anfahrt und kleine Teile", "1", "35,00", "35,00"),
]


def invoice() -> list[Block]:
    out = words(0.08, (0.1, "Stadtwerke Musterstadt")) + words(0.1, (0.1, "Lindenallee 12"))
    out += words(0.2, (0.1, "Sehr geehrte Damen und Herren, wir berechnen Ihnen wie folgt:"))
    out += words(
        0.3, (0.1, "Leistung"), right(0.6, "Menge"), right(0.75, "Preis"), right(0.9, "Betrag")
    )
    for i, (name, count, price, total) in enumerate(ITEMS):
        y = 0.325 + 0.02 * i
        out += words(y, (0.1, name), right(0.6, count), right(0.75, price), right(0.9, total))
    out += words(0.4, (0.6, "Summe"), right(0.9, "2.584,00"))
    out += words(0.5, (0.1, "Bitte überweisen Sie den Betrag innerhalb von 14 Tagen."))
    return out


def test_rows_and_columns_are_read_without_any_lines() -> None:
    (table,) = tables.find_tables(invoice(), tables.shipped_model())
    assert table.texts() == [["Leistung", "Menge", "Preis", "Betrag"], *(list(i) for i in ITEMS)]
    assert table.heads == 1
    assert table.box[0] == pytest.approx(0.1)


def test_prose_and_an_empty_page_hold_no_table() -> None:
    text = [
        b
        for i in range(12)
        for b in words(
            0.1 + 0.02 * i, (0.1, "Der Vertrag läuft auf unbestimmte Zeit und kann enden")
        )
    ]
    model = tables.shipped_model()
    assert tables.find_tables(text, model) == []
    assert tables.find_tables([], model) == []


def test_a_crooked_photo_reads_like_a_straight_page() -> None:
    crooked = [
        Block(b.text, b.x, b.y + 0.05 * (b.x + b.width / 2 - 0.5), b.width) for b in invoice()
    ]
    model = tables.shipped_model()
    (straight,) = tables.find_tables(invoice(), model)
    assert [t.texts() for t in tables.find_tables(crooked, model)] == [straight.texts()]


def test_a_straight_page_is_left_alone() -> None:
    lines = tables.blocks_to_words(invoice())
    assert tables.straighten(lines) == lines


def test_tables_do_not_run_across_pages() -> None:
    second = [Block(b.text, b.x, b.y, b.width, page=2) for b in invoice()]
    found = tables.find_tables([*invoice(), *second], tables.shipped_model())
    assert len(found) == 2
    assert len({t.page for t in found}) == 2


def test_model_file_round_trip_and_broken_files() -> None:
    model = tables.shipped_model()
    data = json.loads(json.dumps(tables.model_to_json(model)))
    again = tables.model_from_json(data)
    np.testing.assert_allclose(again.layers[0][0], model.layers[0][0])
    with pytest.raises(ValueError, match="roles"):
        tables.model_from_json({**data, "roles": ["row"]})
    with pytest.raises(ValueError, match="inputs"):
        tables.model_from_json({**data, "layers": data["layers"][1:]})


def test_a_page_of_small_print_is_straightened_quickly() -> None:
    page = [
        Block("Wort", 0.05 + 0.03 * (i % 30), 0.02 + 0.0045 * (i // 30), 0.025) for i in range(6000)
    ]
    started = time.perf_counter()
    tables.straighten(tables.blocks_to_words(page))
    assert time.perf_counter() - started < 2
