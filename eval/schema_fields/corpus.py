# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
"""Synthetic invoices with field ground truth for schema-field extraction benchmarks.

Commercially clean: every document is generated here. The split is by layout family *and* by
label vocabulary, so a model never sees a test layout or a test label wording during training.
"""

from __future__ import annotations

import random
from dataclasses import dataclass, field
from datetime import date, timedelta
from pathlib import Path

from fpdf import FPDF

FIELDS = (
    "invoice_number",
    "invoice_date",
    "vendor",
    "total_amount",
    "tax_amount",
    "due_date",
    "iban",
)

FIELD_TYPES = {
    "invoice_number": "text",
    "invoice_date": "date",
    "vendor": "text",
    "total_amount": "currency",
    "tax_amount": "currency",
    "due_date": "date",
    "iban": "text",
}

# Schema as a user would define it (name + meaning). Used by every extractor under test.
SCHEMA = {
    "invoice_number": (
        "Rechnungsnummer",
        "Eindeutige Nummer, die der Lieferant der Rechnung gibt; nicht Kunden- oder Bestellnummer.",
    ),
    "invoice_date": (
        "Rechnungsdatum",
        "Ausstellungsdatum der Rechnung, nicht Liefer- oder Leistungsdatum.",
    ),
    "vendor": ("Lieferant", "Firma, die die Rechnung stellt."),
    "total_amount": (
        "Gesamtbetrag",
        "Bruttobetrag inklusive Steuer, den der Empfänger zahlen soll.",
    ),
    "tax_amount": ("Steuerbetrag", "Umsatzsteuer- bzw. Mehrwertsteuerbetrag."),
    "due_date": ("Fälligkeit", "Datum, bis zu dem gezahlt werden muss."),
    "iban": ("IBAN", "Bankverbindung des Lieferanten für die Überweisung."),
}

# Label wordings. Train and test use disjoint sets.
VOCAB_TRAIN = {
    "invoice_number": ["Rechnungsnummer", "Invoice No.", "Rechnung Nr."],
    "invoice_date": ["Rechnungsdatum", "Invoice date", "Datum"],
    "total_amount": ["Gesamtbetrag", "Total", "Rechnungsbetrag"],
    "tax_amount": ["MwSt. 19 %", "VAT 19%", "Umsatzsteuer"],
    "due_date": ["Zahlbar bis", "Due date", "Fällig am"],
    "iban": ["IBAN"],
    "customer_number": ["Kundennummer", "Customer No."],
    "order_number": ["Bestellnummer", "PO number"],
    "delivery_date": ["Lieferdatum", "Delivery date"],
    "net_amount": ["Nettobetrag", "Subtotal"],
}
VOCAB_TEST = {
    "invoice_number": ["Rechnungs-Nr.", "Beleg-Nr.", "Invoice number", "Bill #"],
    "invoice_date": ["Belegdatum", "Date of issue", "Ausgestellt am"],
    "total_amount": ["Zu zahlen", "Amount due", "Endbetrag", "Gesamt brutto"],
    "tax_amount": ["zzgl. 19 % USt.", "Tax", "Mehrwertsteuer"],
    "due_date": ["Fälligkeitsdatum", "Payment due", "Bitte zahlen bis"],
    "iban": ["IBAN", "Bankverbindung IBAN"],
    "customer_number": ["Kunden-Nr.", "Account no."],
    "order_number": ["Auftrags-Nr.", "Order ref."],
    "delivery_date": ["Leistungsdatum", "Ship date"],
    "net_amount": ["Summe netto", "Net total"],
}

VENDORS = [
    "Möbelwerk Lindtal GmbH",
    "Druckerei Wellen KG",
    "Elektro Hansen e.K.",
    "Kältetechnik Ostsee GmbH",
    "Nordlicht Software AG",
    "Brandt & Söhne OHG",
    "Harbor Supplies Ltd.",
    "Bergmann Logistik GmbH",
    "Atelier Rosenthal",
    "Stadtwerke Nordhafen",
    "Kanzlei Berger & Roth",
    "Fischer Bau GmbH & Co. KG",
    "Greenfield Consulting LLC",
    "Schreinerei Vogt",
    "Alpine Office Solutions GmbH",
    "Medienhaus Kranich",
]
CUSTOMERS = ["Hafenwerk GmbH", "Musterfirma AG", "Beispiel & Partner", "Acme Europe B.V."]
STREETS = ["Hafenstraße 12", "Am Markt 3", "Industrieweg 41", "Lindenallee 7", "Main Street 220"]
CITIES = ["24103 Kiel", "20095 Hamburg", "80331 München", "10115 Berlin", "1010 Wien"]
ITEMS = [
    "Beratung",
    "Montage",
    "Schreibtisch Eiche",
    "Wartung Wärmepumpe",
    "Lizenz Jahresabo",
    "Druck Flyer A5",
    "Lieferpauschale",
    "Software Support",
    "Rollcontainer",
    "Kabelmaterial",
]

MONTHS_DE = [
    "Januar",
    "Februar",
    "März",
    "April",
    "Mai",
    "Juni",
    "Juli",
    "August",
    "September",
    "Oktober",
    "November",
    "Dezember",
]
MONTHS_EN = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
]


@dataclass
class GroundTruth:
    """Canonical values: ISO dates, amounts as cents, text as written."""

    values: dict[str, str]
    shown: dict[str, str] = field(default_factory=dict)


@dataclass
class Sample:
    doc_id: str
    family: str
    split: str
    pdf: Path
    truth: GroundTruth


def _fmt_date(d: date, style: int) -> str:
    if style == 0:
        return d.strftime("%d.%m.%Y")
    if style == 1:
        return d.isoformat()
    if style == 2:
        return f"{d.day}. {MONTHS_DE[d.month - 1]} {d.year}"
    return f"{MONTHS_EN[d.month - 1]} {d.day}, {d.year}"


def _fmt_amount(cents: int, style: int) -> str:
    euros, rest = divmod(cents, 100)
    de = f"{euros:,}".replace(",", ".") + f",{rest:02d}"
    en = f"{euros:,}" + f".{rest:02d}"
    return [f"{de} €", f"EUR {en}", f"{euros}.{rest:02d} EUR", f"€ {de}"][style]


def _iban(rng: random.Random) -> str:
    digits = "".join(str(rng.randint(0, 9)) for _ in range(20))
    raw = f"DE{rng.randint(10, 99)}{digits}"
    return " ".join(raw[i : i + 4] for i in range(0, len(raw), 4))


def _ascii(text: str) -> str:
    return text.replace("€", "EUR").replace("–", "-")


class _Doc:
    def __init__(self) -> None:
        self.pdf = FPDF(unit="mm", format="A4")
        self.pdf.set_auto_page_break(False)
        self.pdf.add_page()
        self.font = "Helvetica"

    def text(
        self,
        x: float,
        y: float,
        s: str,
        size: float = 9,
        bold: bool = False,
        align: str = "L",
        w: float = 0,
    ) -> None:
        self.pdf.set_font(self.font, "B" if bold else "", size)
        s = s.replace("€", "EUR").replace("·", "-").encode("latin-1", "replace").decode("latin-1")
        if align == "R" and w:
            self.pdf.set_xy(x, y)
            self.pdf.cell(w, 4, s, align="R")
        else:
            self.pdf.text(x, y + 3, s)


def _instance(rng: random.Random, vocab: dict[str, list[str]]) -> dict:
    issued = date(2026, 1, 1) + timedelta(days=rng.randint(0, 330))
    lines = []
    for _ in range(rng.randint(1, 6)):
        qty = rng.randint(1, 8)
        price = rng.randint(800, 120000)
        lines.append((rng.choice(ITEMS), qty, price, qty * price))
    net = sum(l[3] for l in lines)
    tax = round(net * 0.19)
    return {
        "vendor": rng.choice(VENDORS),
        "customer": rng.choice(CUSTOMERS),
        "street": rng.choice(STREETS),
        "city": rng.choice(CITIES),
        "number": rng.choice(["RE-", "INV-", "", "R"])
        + f"{issued.year}-{rng.randint(10, 9999):04d}",
        "customer_number": f"{rng.randint(10000, 99999)}",
        "order_number": f"PO-{rng.randint(1000, 9999)}",
        "issued": issued,
        "delivered": issued - timedelta(days=rng.randint(1, 20)),
        "due": issued + timedelta(days=rng.choice([7, 14, 30])),
        "lines": lines,
        "net": net,
        "tax": tax,
        "total": net + tax,
        "iban": _iban(rng),
        "label": {k: rng.choice(v) for k, v in vocab.items()},
        "date_style": rng.randint(0, 3),
        "amount_style": rng.randint(0, 3),
    }


def _truth(inst: dict) -> GroundTruth:
    shown = {k: v for k, v in inst["label"].items() if k in FIELDS}
    return GroundTruth(
        shown=shown,
        values={
            "invoice_number": inst["number"],
            "invoice_date": inst["issued"].isoformat(),
            "vendor": inst["vendor"],
            "total_amount": str(inst["total"]),
            "tax_amount": str(inst["tax"]),
            "due_date": inst["due"].isoformat(),
            "iban": inst["iban"].replace(" ", ""),
        },
    )


def _items_table(d: _Doc, inst: dict, y: float, x: float = 20, compact: bool = False) -> float:
    a = inst["amount_style"]
    d.text(x, y, "Pos.  Beschreibung" if not compact else "Artikel", 8, True)
    d.text(x + 95, y, "Menge", 8, True)
    d.text(x + 140, y, "Betrag", 8, True, "R", 30)
    y += 6
    for i, (name, qty, _price, line) in enumerate(inst["lines"], 1):
        d.text(x, y, f"{i}     {name}" if not compact else name, 8)
        d.text(x + 95, y, str(qty), 8)
        d.text(x + 140, y, _fmt_amount(line, a), 8, False, "R", 30)
        y += 5
    return y + 3


def _totals(d: _Doc, inst: dict, y: float, x: float = 110) -> float:
    a, lab = inst["amount_style"], inst["label"]
    for key, cents, bold in (
        ("net_amount", inst["net"], False),
        ("tax_amount", inst["tax"], False),
        ("total_amount", inst["total"], True),
    ):
        d.text(x, y, lab[key], 9, bold)
        d.text(x + 50, y, _fmt_amount(cents, a), 9, bold, "R", 30)
        y += 6
    return y


def _family_classic(d: _Doc, inst: dict) -> None:
    ds, lab = inst["date_style"], inst["label"]
    d.text(20, 15, inst["vendor"], 13, True)
    d.text(20, 21, f"{inst['street']} · {inst['city']}", 8)
    d.text(20, 45, inst["customer"], 9)
    d.text(20, 50, rng_free_street(inst), 9)
    rows = [
        ("invoice_number", inst["number"]),
        ("invoice_date", _fmt_date(inst["issued"], ds)),
        ("customer_number", inst["customer_number"]),
        ("delivery_date", _fmt_date(inst["delivered"], ds)),
    ]
    y = 40
    for key, val in rows:
        d.text(120, y, lab[key] + ":", 9)
        d.text(158, y, val, 9)
        y += 5
    d.text(20, 75, "Rechnung", 14, True)
    y = _items_table(d, inst, 88)
    y = _totals(d, inst, y + 4)
    d.text(20, y + 10, f"{lab['due_date']} {_fmt_date(inst['due'], ds)}", 9)
    d.text(20, 280, f"{inst['vendor']} · {lab['iban']}: {inst['iban']} · Amtsgericht Kiel", 7)


def rng_free_street(inst: dict) -> str:
    return (
        "Kundenweg 5, 24103 Kiel"
        if inst["customer"].endswith("GmbH")
        else "Business Park 1, 20095 Hamburg"
    )


def _family_stacked(d: _Doc, inst: dict) -> None:
    ds, lab = inst["date_style"], inst["label"]
    d.text(140, 15, inst["vendor"], 11, True)
    d.text(140, 20, inst["street"], 8)
    d.text(140, 24, inst["city"], 8)
    d.text(20, 20, "INVOICE", 18, True)
    cols = [
        ("invoice_number", inst["number"]),
        ("invoice_date", _fmt_date(inst["issued"], ds)),
        ("order_number", inst["order_number"]),
        ("due_date", _fmt_date(inst["due"], ds)),
    ]
    x = 20
    for key, val in cols:
        d.text(x, 50, lab[key], 8, True)
        d.text(x, 55, val, 9)
        x += 45
    d.text(20, 68, f"Bill to: {inst['customer']}", 9)
    y = _items_table(d, inst, 80)
    y = _totals(d, inst, y + 2, 115)
    d.text(20, y + 12, f"{lab['iban']} {inst['iban']}", 8)
    d.text(20, 285, "Thank you for your business.", 7)


def _family_inline(d: _Doc, inst: dict) -> None:
    ds, a = inst["date_style"], inst["amount_style"]
    d.text(20, 15, inst["vendor"], 12, True)
    d.text(20, 20, f"{inst['street']}, {inst['city']}", 8)
    d.text(20, 40, inst["customer"], 9)
    d.text(20, 60, f"Rechnung {inst['number']} vom {_fmt_date(inst['issued'], ds)}", 11, True)
    d.text(
        20,
        70,
        f"Ihre Bestellung {inst['order_number']}, geliefert am {_fmt_date(inst['delivered'], ds)}.",
        9,
    )
    y = _items_table(d, inst, 82)
    d.text(
        20,
        y + 4,
        f"Nettobetrag {_fmt_amount(inst['net'], a)}, zuzüglich Umsatzsteuer {_fmt_amount(inst['tax'], a)}.",
        9,
    )
    d.text(
        20,
        y + 10,
        f"Bitte überweisen Sie {_fmt_amount(inst['total'], a)} bis zum {_fmt_date(inst['due'], ds)}",
        9,
        True,
    )
    d.text(20, y + 15, f"auf das Konto IBAN {inst['iban']}.", 9)


def _family_table_header(d: _Doc, inst: dict) -> None:
    ds, lab = inst["date_style"], inst["label"]
    d.text(20, 15, inst["vendor"], 12, True)
    d.text(150, 15, inst["city"], 8)
    keys = [
        ("invoice_number", inst["number"]),
        ("customer_number", inst["customer_number"]),
        ("invoice_date", _fmt_date(inst["issued"], ds)),
        ("due_date", _fmt_date(inst["due"], ds)),
    ]
    x = 20
    for key, _ in keys:
        d.text(x, 40, lab[key], 8, True)
        x += 42
    x = 20
    for _, val in keys:
        d.text(x, 46, val, 9)
        x += 42
    y = _items_table(d, inst, 60)
    y = _totals(d, inst, y, 105)
    d.text(20, 270, f"{inst['vendor']}", 7)
    d.text(20, 274, f"{lab['iban']}: {inst['iban']}", 7)


def _family_right(d: _Doc, inst: dict) -> None:
    ds, lab, a = inst["date_style"], inst["label"], inst["amount_style"]
    d.text(20, 25, inst["customer"], 9)
    d.text(110, 12, inst["vendor"], 12, True, "R", 80)
    y = 30
    for key, val in (
        ("invoice_number", inst["number"]),
        ("order_number", inst["order_number"]),
        ("invoice_date", _fmt_date(inst["issued"], ds)),
        ("delivery_date", _fmt_date(inst["delivered"], ds)),
        ("due_date", _fmt_date(inst["due"], ds)),
    ):
        d.text(110, y, lab[key], 8, False, "L")
        d.text(150, y, val, 8, False, "R", 40)
        y += 5
    y = _items_table(d, inst, 70)
    d.text(110, y + 4, lab["total_amount"], 11, True)
    d.text(150, y + 4, _fmt_amount(inst["total"], a), 11, True, "R", 40)
    d.text(110, y + 11, lab["tax_amount"], 8)
    d.text(150, y + 11, _fmt_amount(inst["tax"], a), 8, False, "R", 40)
    d.text(110, y + 16, lab["net_amount"], 8)
    d.text(150, y + 16, _fmt_amount(inst["net"], a), 8, False, "R", 40)
    d.text(20, 282, f"{lab['iban']} {inst['iban']}", 7)


def _family_receipt(d: _Doc, inst: dict) -> None:
    ds, lab, a = inst["date_style"], inst["label"], inst["amount_style"]
    x = 70
    d.text(x, 15, inst["vendor"], 10, True)
    d.text(x, 20, inst["street"], 7)
    d.text(x, 30, f"{lab['invoice_number']} {inst['number']}", 8)
    d.text(x, 35, _fmt_date(inst["issued"], ds), 8)
    y = 45
    for name, _qty, _price, line in inst["lines"]:
        d.text(x, y, name, 8)
        d.text(x + 40, y, _fmt_amount(line, a), 8, False, "R", 30)
        y += 5
    d.text(x, y + 3, lab["total_amount"], 10, True)
    d.text(x + 40, y + 3, _fmt_amount(inst["total"], a), 10, True, "R", 30)
    d.text(x, y + 9, lab["tax_amount"], 7)
    d.text(x + 40, y + 9, _fmt_amount(inst["tax"], a), 7, False, "R", 30)
    d.text(x, y + 16, f"{lab['due_date']} {_fmt_date(inst['due'], ds)}", 7)
    d.text(x, y + 21, f"IBAN {inst['iban']}", 7)


FAMILIES = {
    "classic": _family_classic,
    "stacked": _family_stacked,
    "inline": _family_inline,
    "table_header": _family_table_header,
    "right": _family_right,
    "receipt": _family_receipt,
}
TRAIN_FAMILIES = ("classic", "stacked", "inline")
TEST_FAMILIES = ("table_header", "right", "receipt")


def generate(out_dir: Path, per_family: int = 40, seed: int = 7) -> list[Sample]:
    out_dir.mkdir(parents=True, exist_ok=True)
    samples: list[Sample] = []
    for family, render in FAMILIES.items():
        split = "train" if family in TRAIN_FAMILIES else "test"
        vocab = VOCAB_TRAIN if split == "train" else VOCAB_TEST
        rng = random.Random(f"{seed}:{family}")
        for i in range(per_family):
            inst = _instance(rng, vocab)
            d = _Doc()
            render(d, inst)
            path = out_dir / f"{family}-{i:03d}.pdf"
            d.pdf.output(str(path))
            samples.append(Sample(f"{family}-{i:03d}", family, split, path, _truth(inst)))
    return samples
