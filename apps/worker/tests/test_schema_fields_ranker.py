# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from docuvate_worker.infrastructure.ml.schema_fields.blocks import blocks_to_words
from docuvate_worker.infrastructure.ml.schema_fields.candidates import (
    extract_candidates,
    group_lines,
)
from docuvate_worker.infrastructure.ml.schema_fields.encoder import HashedNgramEncoder
from docuvate_worker.infrastructure.ml.schema_fields.extract import extract_fields
from docuvate_worker.infrastructure.ml.schema_fields.features import (
    FEATURES,
    Exemplar,
    FieldDef,
    build_matrix,
    shape,
    signature,
)
from docuvate_worker.infrastructure.ml.schema_fields.ranker import (
    RankerModel,
    fit_platt,
    threshold_for_precision,
    train,
)


@dataclass
class B:
    page: int
    x: float
    y: float
    width: float
    height: float
    text: str


def _doc(number: str, total: str, label: str = "Rechnungsnummer") -> list[B]:
    return [
        B(1, 0.1, 0.05, 0.3, 0.02, "Muster GmbH"),
        B(1, 0.55, 0.15, 0.18, 0.012, label),
        B(1, 0.78, 0.15, 0.12, 0.012, number),
        B(1, 0.55, 0.18, 0.18, 0.012, "Kundennummer"),
        B(1, 0.78, 0.18, 0.12, 0.012, "40411"),
        B(1, 0.55, 0.6, 0.15, 0.012, "Nettobetrag"),
        B(1, 0.75, 0.6, 0.15, 0.012, "100,00 EUR"),
        B(1, 0.55, 0.63, 0.15, 0.012, "Gesamtbetrag"),
        B(1, 0.75, 0.63, 0.15, 0.012, total),
    ]


def test_blocks_split_into_words_with_relative_boxes() -> None:
    words = blocks_to_words([B(2, 0.1, 0.2, 0.4, 0.02, "Rechnung Nr. 42")])
    assert [w.text for w in words] == ["Rechnung", "Nr.", "42"]
    assert words[0].page == 1
    assert words[0].x0 == 0.1
    assert words[-1].x1 <= 0.5 + 1e-9


def test_candidates_are_typed_and_keep_their_key_context() -> None:
    cands = extract_candidates(group_lines(blocks_to_words(_doc("RE-2026-0042", "119,00 EUR"))))
    kinds = {c.kind for c in cands}
    assert {"text", "currency"} <= kinds
    number = next(c for c in cands if c.value == "RE-2026-0042")
    assert "Rechnungsnummer" in number.left
    assert shape("RE-2026-0042") == "aa-9999-9999"


def test_amounts_are_read_whole() -> None:
    def amounts(text: str) -> list[str]:
        words = blocks_to_words([B(1, 0.1, 0.1, 0.8, 0.012, text)])
        return [c.value for c in extract_candidates(group_lines(words)) if c.kind == "currency"]

    assert amounts("Gesamt 1644,76 EUR") == ["1644,76 EUR"]
    assert amounts("Gesamt 1.644,76 EUR") == ["1.644,76 EUR"]
    assert amounts("Gesamt 1 644,76 EUR") == ["1 644,76 EUR"]
    assert amounts("Total 12,345,678.90 USD") == ["12,345,678.90 USD"]
    assert amounts("Gutschrift -20,00 €") == ["-20,00 €"]
    # Neighbouring numbers and longer numbers are not cut into amounts.
    assert amounts("Kunde 40411 100,00 EUR") == ["100,00 EUR"]
    assert amounts("Version 4.5.12") == []


def test_ranker_learns_a_field_from_its_definition_and_calibrates() -> None:
    enc = HashedNgramEncoder(512)
    spec = FieldDef("invoice_number", "Rechnungsnummer", "text", "Nummer der Rechnung")
    groups = []
    for i in range(12):
        words = blocks_to_words(_doc(f"RE-2026-{i:04d}", f"{100 + i},00 EUR"))
        cands = extract_candidates(group_lines(words))
        m = build_matrix(spec, cands, enc)
        y = np.array([c.value == f"RE-2026-{i:04d}" for c in cands], dtype=float)
        groups.append((m, y))
    model = RankerModel(train(groups))
    words = blocks_to_words(_doc("RE-2026-9999", "500,00 EUR"))
    out = extract_fields(words, [spec], model, enc)
    assert out[0].value == "RE-2026-9999"
    assert 0.0 <= out[0].confidence <= 1.0
    assert model.to_json()["features"] == list(FEATURES)
    restored = RankerModel.from_json(model.to_json())
    assert np.allclose(restored.weights, model.weights)


def test_exemplar_signature_and_threshold_helpers() -> None:
    enc = HashedNgramEncoder(256)
    words = blocks_to_words(_doc("RE-1", "119,00 EUR"))
    cands = extract_candidates(group_lines(words))
    spec = FieldDef("total", "Gesamt", "currency")
    m = build_matrix(spec, cands, enc)
    idx = next(i for i, c in enumerate(cands) if c.value.startswith("119"))
    spec_ex = FieldDef(
        "total",
        "Gesamt",
        "currency",
        exemplars=[Exemplar("Gesamtbetrag", "119,00 EUR", signature(m[idx]))],
    )
    m2 = build_matrix(spec_ex, cands, enc)
    col = list(FEATURES).index("exemplar_struct")
    assert m2[idx, col] == max(m2[:, col])
    assert threshold_for_precision([0.9, 0.8, 0.4], [True, True, False], 0.99) == 0.8
    a, _b = fit_platt([0.9, 0.2, 0.8, 0.3], [True, False, True, False])
    assert a > 0


def test_schema_fields_route_uses_confirmed_values() -> None:
    from fastapi.testclient import TestClient  # noqa: PLC0415 - app import is heavy

    from docuvate_worker.main import app  # noqa: PLC0415

    def blocks(number: str, total: str) -> list[dict[str, object]]:
        return [b.__dict__ for b in _doc(number, total, label="Beleg-Nr.")]

    body = {
        "blocks": blocks("RE-77-0001", "321,00 EUR"),
        "fields": [
            {"key": "invoice_number", "label": "Rechnungsnummer", "fieldType": "text"},
            {"key": "total", "label": "Gesamtbetrag", "fieldType": "currency"},
        ],
        "confirmed": [
            {
                "fieldKey": "invoice_number",
                "value": "RE-77-0042",
                "blocks": blocks("RE-77-0042", "1,00 EUR"),
            },
            {
                "fieldKey": "total",
                "value": "99,00 EUR",
                "blocks": blocks("RE-77-0043", "99,00 EUR"),
            },
        ],
    }
    client = TestClient(app)
    res = client.post(
        "/v1/extract/schema-fields", json=body, headers={"X-Worker-Secret": "worker-shared-secret"}
    )
    assert res.status_code == 200
    data = res.json()
    got = {f["key"]: f for f in data["fields"]}
    assert data["modelVersion"].startswith("schema-fields")
    assert got["invoice_number"]["value"] == "RE-77-0001"
    assert got["total"]["value"].startswith("321")
    assert got["total"]["page"] == 1
