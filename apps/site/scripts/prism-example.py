# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Runs the shipped Prism model on an invented invoice for the example on /prism.

Run it again when the page moves to another model (needs numpy):
    PYTHONPATH=apps/worker/src python3 apps/site/scripts/prism-example.py
"""

import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from docuvate_worker.infrastructure.ml.prism import fusion_service
from docuvate_worker.infrastructure.ml.prism.artifact import load_artifact
from docuvate_worker.infrastructure.ml.prism.options import options_from_blocks
from docuvate_worker.infrastructure.ml.prism.service import Example
from docuvate_worker.infrastructure.ml.schema_fields.features import FieldDef

ROOT = Path(__file__).resolve().parents[3]
MODEL = "prism-fusion-6"
TARGET = ROOT / "apps/site/src/content/prism/example.json"

# Labels of the invoice, its values, the values of an earlier invoice, and the fields to read. The
# last entry of a field names the value that a person confirmed on the earlier invoice.
INVOICES = {
    "de": {
        "labels": [
            "Stadtwerke Musterstadt GmbH", "Rechnung", "Rechnungsnummer", "Rechnungsdatum",
            "Fällig am", "Position", "Betrag", "Strom, Abschlag", "Nettobetrag",
            "Umsatzsteuer 19 %", "Gesamtbetrag",
        ],
        "values": ["SW-2026-0418", "03.11.2026", "17.11.2026", "72,00 €", "13,68 €", "85,68 €"],
        "earlier": ["SW-2026-0322", "02.10.2026", "16.10.2026", "64,00 €", "12,16 €", "76,16 €"],
        "fields": [
            ("Zu zahlen", "currency", 5), ("Gesamtbetrag", "currency", 5),
            ("Rechnungsnummer", "text", 0), ("Zahlbar bis", "date", 2),
            ("Kundennummer", "text", None),
        ],
    },
    "en": {
        "labels": [
            "Sampletown Utilities Ltd", "Invoice", "Invoice number", "Invoice date",
            "Due date", "Item", "Amount", "Electricity, instalment", "Net amount",
            "VAT 19 %", "Total amount",
        ],
        "values": ["SU-2026-0418", "03/11/2026", "17/11/2026", "€72.00", "€13.68", "€85.68"],
        "earlier": ["SU-2026-0322", "02/10/2026", "16/10/2026", "€64.00", "€12.16", "€76.16"],
        "fields": [
            ("To pay", "currency", 5), ("Total amount", "currency", 5),
            ("Invoice number", "text", 0), ("Payable by", "date", 2),
            ("Customer number", "text", None),
        ],
    },
}  # fmt: skip


@dataclass
class Block:
    text: str
    x: float
    y: float
    width: float
    height: float = 0.016
    page: int = 1


def invoice(labels: list[str], values: list[str]) -> list[Block]:
    sender, title, number, date, due, item, amount, line, net, tax, total = labels
    rows = [
        (sender, 0.1, 0.06), (title, 0.1, 0.17),
        (number, 0.1, 0.24), (values[0], 0.36, 0.24),
        (date, 0.1, 0.27), (values[1], 0.36, 0.27),
        (due, 0.1, 0.30), (values[2], 0.36, 0.30),
        (item, 0.1, 0.40), (amount, 0.72, 0.40),
        (line, 0.1, 0.44), (values[3], 0.72, 0.44),
        (net, 0.44, 0.54), (values[3], 0.72, 0.54),
        (tax, 0.44, 0.57), (values[4], 0.72, 0.57),
        (total, 0.44, 0.61), (values[5], 0.72, 0.61),
    ]  # fmt: skip
    return [Block(text, x, y, len(text) * 0.0088) for text, x, y in rows]


def run(spec: dict) -> dict:
    artifact = load_artifact(ROOT / "apps/worker/models/prism" / MODEL)
    model = artifact.fusion
    paper = invoice(spec["labels"], spec["values"])
    before = invoice(spec["labels"], spec["earlier"])
    options = options_from_blocks(paper, model.reads_sentences, model.wide)
    boxes = {
        o.text: o.box for o in options_from_blocks(before, model.reads_sentences, model.wide)
    }
    number = {(o.text, o.box): i for i, o in enumerate(options)}

    # The result names the likeliest values only; the chance of "not in the document" is read here.
    chances: list[np.ndarray] = []
    decide = fusion_service._decide

    def listen(*args: object) -> object:
        chances.append(args[4])  # type: ignore[arg-type]
        return decide(*args)  # type: ignore[arg-type]

    fusion_service._decide = listen  # type: ignore[assignment]
    answers = {}
    try:
        for label, kind, confirmed in spec["fields"]:
            field = FieldDef(label, label, kind, "")
            value = None if confirmed is None else spec["earlier"][confirmed]
            example = [Example(label, value, before, 0, boxes[value], {})] if value else []
            answers[label] = []
            for examples in ([], example):
                run = fusion_service.run_fusion(paper, [field], artifact, examples=examples)
                result = run.results[0]
                answers[label].append(
                    {
                        "places": {
                            number[(c.unit.text, c.unit.box)]: round(c.score, 4)
                            for c in result.candidates
                            if c.score >= 0.0005
                        },
                        "none": round(float(chances[-1][-1]), 4),
                        "confidence": round(result.confidence, 4),
                        "decision": {"none": "open"}.get(result.decision, result.decision),
                    }
                )
    finally:
        fusion_service._decide = decide
    printed = [
        next(i for i, o in enumerate(options) if o.text == b.text and abs(o.box[1] - b.y) < 1e-6)
        for b in paper
    ]
    return {"places": [o.text for o in options], "printed": printed, "answers": answers}


if __name__ == "__main__":
    result = {locale: run(spec) for locale, spec in INVOICES.items()}
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
