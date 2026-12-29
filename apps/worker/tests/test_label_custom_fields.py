import pytest

from docuvate_worker.infrastructure.extractors.label_custom_fields import (
    extract_label_custom_fields,
)


def test_extract_near_label_and_amount() -> None:
    text = "Rechnung\nRechnungsdatum: 01.02.2024\nBetrag: EUR 12,50"
    fields = extract_label_custom_fields(
        text,
        tag_name="Rechnung",
        fields=[
            {"key": "invoice_date", "label": "Rechnungsdatum", "field_type": "date"},
            {"key": "amount", "label": "Betrag", "field_type": "currency"},
        ],
    )
    by_key = {f.key: f.value for f in fields}
    assert by_key["invoice_date"] == "01.02.2024"
    assert by_key["amount"] == "EUR 12,50"


@pytest.mark.parametrize(
    ("line", "value"),
    [
        ("Date of issue: December 31, 2026", "December 31, 2026"),
        ("Date of issue December 31, 2026", "December 31, 2026"),
        ("Date of issue: 31. Dezember 2026", "31. Dezember 2026"),
        ("Date of issue: 2026-12-31", "2026-12-31"),
        ("Date of issue: 1.2.2027", "1.2.2027"),
        ("Date of issue 31.12.2026", "31.12.2026"),
    ],
)
def test_date_next_to_its_label_wins_over_another_date(line: str, value: str) -> None:
    fields = extract_label_custom_fields(
        f"Delivered 01.02.2024\n{line}",
        tag_name="Invoice",
        fields=[{"key": "invoice_date", "label": "Date of issue", "field_type": "date"}],
    )
    assert [(f.value, f.confidence) for f in fields] == [(value, 0.78)]


def test_absender_strips_doubled_label_prefix() -> None:
    text = "Absender: Kurzer Absender: Demo Nord GmbH\nBruttobetrag: 12.500,00 EUR"
    fields = extract_label_custom_fields(
        text,
        tag_name="Rechnung",
        fields=[{"key": "absender", "label": "Absender", "field_type": "text"}],
    )
    by_key = {f.key: f.value for f in fields}
    assert by_key["absender"] == "Demo Nord GmbH"


def test_multiline_absender_address_block() -> None:
    text = "\n".join(
        [
            "Rechnung",
            "Absender: Nordwind GmbH",
            "Marktplatz 3",
            "20095 Hamburg",
            "Betrag: EUR 10,00",
        ]
    )
    fields = extract_label_custom_fields(
        text,
        tag_name="Rechnung",
        fields=[{"key": "absender", "label": "Absender", "field_type": "text"}],
    )
    by_key = {f.key: f.value for f in fields}
    assert by_key["absender"] == "Nordwind GmbH Marktplatz 3 20095 Hamburg"


def test_invoice_vendor_suggestion_fixture_date_and_amount() -> None:
    text = "\n".join(
        [
            "Rechnung Demo",
            "Rechnungsnummer: INV-2026-0042",
            "Rechnungsdatum: 15.03.2026",
            "Synthetic Nine Word Academic Title Case Example Heading",
            "Layout Regression Fixture Notes",
            "Kurzer Absender: Demo Nord GmbH",
            "Bruttobetrag: 12.500,00 EUR",
        ]
    )
    fields = extract_label_custom_fields(
        text,
        tag_name="Rechnung",
        fields=[
            {"key": "rechnungsdatum", "label": "Rechnungsdatum", "field_type": "date"},
            {"key": "betrag", "label": "Betrag", "field_type": "currency"},
        ],
    )
    by_key = {f.key: f.value for f in fields}
    assert by_key["rechnungsdatum"] == "15.03.2026"
    assert by_key["betrag"] == "12.500,00 EUR"


def test_absender_from_catalog_label_line() -> None:
    text = "Rechnung Layout-Workspace Demo\nAbsender: Demo Nord GmbH"
    fields = extract_label_custom_fields(
        text,
        tag_name="Rechnung",
        fields=[{"key": "absender", "label": "Absender", "field_type": "text"}],
    )
    by_key = {f.key: f.value for f in fields}
    assert by_key["absender"] == "Demo Nord GmbH"


def test_correction_example_fills_missing_currency_field() -> None:
    text = "Entgeltnachweis\nBruttoentgelt\n3.500,00 EUR"
    fields = extract_label_custom_fields(
        text,
        tag_name="Dokument",
        fields=[{"key": "bruttoentgelt", "label": "Bruttoentgelt", "field_type": "currency"}],
        examples=[{"field_key": "bruttoentgelt", "value": "3.500,00", "label_tag_ids": []}],
    )
    assert any(row.key == "bruttoentgelt" and row.value == "3.500,00 EUR" for row in fields)


def test_correction_teaches_ebeschv_gesamtbrutto_first_amount() -> None:
    examples = [
        {
            "field_key": "bruttoentgelt",
            "value": "6.400,00",
            "label": "Gesamtbrutto (EBeschV)",
            "label_tag_ids": [],
        },
    ] * 3
    texts = [
        "ENTGELTNACHWEIS 01.03.2024\n/03 Gesamtbrutto (EBeschV) 6.550,00 12.000,00",
        "ENTGELTNACHWEIS 01.04.2024\n/04 Gesamtbrutto (EBeschV) 4.100,00 16.100,00",
        "ENTGELTNACHWEIS 01.05.2024\n/05 Gesamtbrutto (EBeschV) 11.000,00 27.100,00",
    ]
    spec = [{"key": "bruttoentgelt", "label": "Bruttoentgelt", "field_type": "currency"}]
    values = []
    for text in texts:
        rows = extract_label_custom_fields(
            text, tag_name="Entgeltnachweis", fields=spec, examples=examples
        )
        values.extend(row.value for row in rows if row.key == "bruttoentgelt")
    assert values == ["6.550,00", "4.100,00", "11.000,00"]


def test_correction_teaches_catalog_label_anchor_for_different_amounts() -> None:
    examples = [
        {
            "field_key": "bruttoentgelt",
            "value": "6.400,00",
            "label": "Bruttoentgelt",
            "label_tag_ids": [],
        },
        {
            "field_key": "bruttoentgelt",
            "value": "5.432,10",
            "label": "Bruttoentgelt",
            "label_tag_ids": [],
        },
    ]
    text_a = "Entgeltnachweis\nBruttoentgelt 6.550,00"
    text_b = "Entgeltnachweis\nBruttoentgelt 4.100,00"
    spec = [{"key": "bruttoentgelt", "label": "Bruttoentgelt", "field_type": "currency"}]
    rows_a = extract_label_custom_fields(
        text_a, tag_name="Entgeltnachweis", fields=spec, examples=examples
    )
    rows_b = extract_label_custom_fields(
        text_b, tag_name="Entgeltnachweis", fields=spec, examples=examples
    )
    assert {row.value for row in rows_a} == {"6.550,00"}
    assert {row.value for row in rows_b} == {"4.100,00"}


def test_correction_generalizes_rechnungsbetrag_from_catalog_label() -> None:
    examples = [
        {
            "field_key": "rechnungsbetrag",
            "value": "100,00",
            "label": "Rechnungsbetrag",
            "label_tag_ids": [],
        },
        {
            "field_key": "rechnungsbetrag",
            "value": "200,00",
            "label": "Rechnungsbetrag",
            "label_tag_ids": [],
        },
    ]
    text = "Rechnung\nRechnungsbetrag 250,00 EUR"
    spec = [{"key": "rechnungsbetrag", "label": "Rechnungsbetrag", "field_type": "currency"}]
    rows = extract_label_custom_fields(text, tag_name="Rechnung", fields=spec, examples=examples)
    assert {row.value for row in rows} == {"250,00 EUR"}


def test_date_without_colon_uses_near_label_confidence() -> None:
    """Bank-style OCR often emits ``Datum 30.12.2023`` without a colon."""
    text = "\n".join(
        [
            "Kontoauszug Demo",
            "Datum 30.12.2023",
            "Vorgangsnummer 0811549879",
            "Betrag: 100,00 EUR",
        ]
    )
    fields = extract_label_custom_fields(
        text,
        tag_name="Kontoauszug",
        fields=[{"key": "datum", "label": "Datum", "field_type": "date"}],
    )
    assert len(fields) == 1
    assert fields[0].key == "datum"
    assert fields[0].value == "30.12.2023"
    assert fields[0].confidence is not None
    assert fields[0].confidence >= 0.62


def test_date_with_leading_whitespace_on_label_line() -> None:
    text = "Header\n  Datum: 15.01.2026\nBetrag: 1,00 EUR"
    fields = extract_label_custom_fields(
        text,
        tag_name="Rechnung",
        fields=[{"key": "datum", "label": "Datum", "field_type": "date"}],
    )
    assert len(fields) == 1
    assert fields[0].value == "15.01.2026"
    assert fields[0].confidence is not None
    assert fields[0].confidence >= 0.62


def test_bare_date_regex_stays_below_normal_gate() -> None:
    text = "Ohne Label steht nur 01.02.2026 irgendwo im Fließtext."
    fields = extract_label_custom_fields(
        text,
        tag_name="Sonstiges",
        fields=[{"key": "datum", "label": "Datum", "field_type": "date"}],
    )
    assert len(fields) == 1
    assert fields[0].value == "01.02.2026"
    assert fields[0].confidence is not None
    assert fields[0].confidence < 0.62


@pytest.mark.parametrize(
    ("line", "field_type", "expected"),
    [
        ("Gesamtbetrag: 348,67 €", "currency", "348,67 €"),
        ("Gesamtbetrag: 1.204,90€", "currency", "1.204,90€"),
        ("Gesamtbetrag 4.890,00 EUR", "currency", "4.890,00 EUR"),
        ("Gesamtbetrag: CHF 79,99", "currency", "CHF 79,99"),
        ("Gesamtbetrag: 1234,50 $", "currency", "1234,50 $"),
        ("Gesamtbetrag: 348,67", "currency", "348,67"),
        ("Gesamtbetrag: 10,00 20,00 €", "currency", "10,00"),
        ("Gesamtbetrag: 348,67 Europa", "currency", "348,67"),
        ("Gesamtbetrag: 348,67 €", "number", "348,67"),
    ],
)
def test_amount_keeps_the_currency_written_next_to_it(
    line: str, field_type: str, expected: str
) -> None:
    fields = extract_label_custom_fields(
        f"Rechnung\n{line}\nVielen Dank",
        tag_name="Rechnung",
        fields=[{"key": "brutto", "label": "Gesamtbetrag", "field_type": field_type}],
    )
    assert [field.value for field in fields] == [expected]
