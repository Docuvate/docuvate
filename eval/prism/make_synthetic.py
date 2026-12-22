# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Synthetic key/value pages for smoke-testing the trainer and benchmark. Not a quality claim."""

from __future__ import annotations

import argparse
import json
import random
from pathlib import Path

FIELDS = {
    "invoice_number": ("Rechnungsnummer", "text", ["Rechnung Nr.", "Invoice no.", "Belegnummer"]),
    "invoice_date": ("Rechnungsdatum", "date", ["Datum", "Invoice date", "Ausgestellt am"]),
    "total_amount": ("Gesamtbetrag", "currency", ["Summe", "Total", "Zu zahlen"]),
    "tax_amount": ("Steuerbetrag", "currency", ["MwSt", "VAT", "Umsatzsteuer"]),
}


def value(kind: str, rng: random.Random) -> str:
    if kind == "date":
        return f"{rng.randint(1, 28):02d}.{rng.randint(1, 12):02d}.2026"
    if kind == "currency":
        euros = f"{rng.randint(5, 4999):,}".replace(",", ".")
        return f"{euros},{rng.randint(0, 99):02d} EUR"
    return f"R-{rng.randint(10000, 99999)}"


def document(index: int, group: str, rng: random.Random, layout: random.Random) -> dict:
    units: list[dict] = []
    fields = []
    stacked = layout.random() < 0.5
    left = layout.uniform(0.08, 0.45)

    def add(text: str, x: float, y: float) -> str:
        unit = f"u{len(units)}"
        width = min(0.012 * len(text), 0.3)
        units.append({"id": unit, "text": text, "page": 1, "box": [x, y, x + width, y + 0.018]})
        return unit

    add(f"{group.title()} GmbH", 0.08, 0.05)
    order = list(FIELDS)
    layout.shuffle(order)
    for row, key in enumerate(order):
        label, kind, wordings = FIELDS[key]
        y = 0.2 + row * (0.09 if stacked else 0.05)
        entry = {"key": key, "label": label, "type": kind, "value_unit_ids": [],
                 "anchor_unit_ids": []}  # fmt: skip
        if rng.random() > 0.08:
            anchor = add(layout.choice(wordings), left, y)
            vx, vy = (left, y + 0.025) if stacked else (left + 0.28, y)
            entry["anchor_unit_ids"] = [anchor]
            entry["value_unit_ids"] = [add(value(kind, rng), vx, vy)]
        fields.append(entry)
    for n in range(rng.randint(2, 6)):
        add(f"Position {n + 1} Leistung", 0.08, 0.7 + n * 0.03)
        add(value("currency", rng), 0.75, 0.7 + n * 0.03)
    return {
        "id": f"{group}-{index}",
        "group": group,
        "lang": "de",
        "type": "invoice",
        "source": "synthetic",
        "page_sizes": [{"page": 1, "width": 595, "height": 842}],
        "units": units,
        "fields": fields,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--groups", type=int, default=20)
    parser.add_argument("--per-group", type=int, default=5)
    parser.add_argument("--prefix", default="issuer")
    parser.add_argument("--seed", type=int, default=1)
    args = parser.parse_args()
    rng = random.Random(args.seed)
    with args.out.open("w") as handle:
        for g in range(args.groups):
            group = f"{args.prefix}{g:03d}"
            for i in range(args.per_group):
                layout = random.Random(f"{args.seed}-{group}")
                handle.write(json.dumps(document(i, group, rng, layout)) + "\n")


if __name__ == "__main__":
    main()
