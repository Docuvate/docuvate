# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Labels of the marketplace for documents without any example."""

from __future__ import annotations

import json
from dataclasses import dataclass

import numpy as np
import pytest
from fastapi.testclient import TestClient

from docuvate_worker.infrastructure.ml.prism import labels
from docuvate_worker.main import app


@dataclass
class Block:
    text: str
    y: float
    height: float = 0.012
    x: float = 0.1
    width: float = 0.5
    page: int = 1


PAYSLIP = [
    Block("Entgeltabrechnung Dezember 2026", 0.08, 0.02),
    Block("Personalnummer 1234  Steuerklasse 1", 0.15),
    Block("Bruttogehalt 3.500,00", 0.4),
    Block("Lohnsteuer 412,00  Rentenversicherung 325,50", 0.45),
    Block("Auszahlungsbetrag Netto 2.310,44", 0.6),
]
PERSONNEL = {
    "id": "personal",
    "labels": [
        {"name": "Arbeitsvertrag", "description": "Vertrag über eine Anstellung mit Beginn"},
        {
            "name": "Gehaltsabrechnung",
            "description": "Monatliche Lohn- und Gehaltsabrechnung mit Brutto, Abzügen und Netto",
        },
    ],
}


def ask(client: TestClient, secret: str | None, **body: object) -> object:
    headers = {"X-Worker-Secret": secret} if secret else {}
    return client.post("/v1/ml/label-sets/match", json=body, headers=headers)


def test_a_payslip_gets_its_label_from_the_set(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("WORKER_SECRET", "s" * 32)
    document = {
        "document_id": "d",
        "page_ratio": 1.41,
        "page_count": 1,
        "blocks": [vars(b) for b in PAYSLIP],
    }
    with TestClient(app) as client:
        response = ask(client, "s" * 32, documents=[document], label_sets=[PERSONNEL])
        assert response.status_code == 200, response.text
        (match,) = response.json()["matches"]
        assert match["set_id"] == "personal"
        assert match["label"] == "Gehaltsabrechnung"
        assert 0.5 < match["probability"] <= 1
        empty = {**document, "blocks": []}
        assert ask(client, "s" * 32, documents=[empty], label_sets=[PERSONNEL]).json() == {
            "matches": []
        }
        assert ask(client, None, documents=[document], label_sets=[PERSONNEL]).status_code in (
            401,
            403,
        )


def test_probabilities_leave_room_for_none() -> None:
    chance = labels.chances(np.array([[-9.0, -9.0], [9.0, -9.0]], dtype=np.float32))
    assert chance[0].sum() < 0.01
    assert chance[1, 0] > 0.99


def test_model_file_round_trip_and_wrong_size() -> None:
    model = labels.shipped_model()
    data = json.loads(json.dumps(labels.model_to_json(model)))
    np.testing.assert_allclose(labels.model_from_json(data).label, model.label)
    with pytest.raises(ValueError, match="inputs"):
        labels.model_from_json({**data, "head": data["scale"]})
