# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""ZUGFeRD and XRechnung: values come from the XML, whatever the page shows."""

from __future__ import annotations

import io
import json
import shutil
from pathlib import Path

import pytest
from pypdf import PdfReader, PdfWriter

from docuvate_worker.application import extract as extract_module
from docuvate_worker.domain.models import ExtractedField, ExtractionResult
from docuvate_worker.infrastructure.e_invoice.embedded import read_embedded_e_invoice
from docuvate_worker.infrastructure.e_invoice.parse import parse_e_invoice
from docuvate_worker.infrastructure.e_invoice.render import render_e_invoice_pdf
from docuvate_worker.presentation.extract_subprocess_runner import (
    extraction_result_from_wire,
    extraction_result_to_wire,
)

FIXTURES = Path(__file__).parent / "fixtures" / "e_invoice"
CII = (FIXTURES / "cii.xml").read_bytes()
UBL = (FIXTURES / "ubl.xml").read_bytes()
ZUGFERD_1 = (FIXTURES / "zugferd1.xml").read_bytes()

needs_typst = pytest.mark.skipif(shutil.which("typst") is None, reason="typst CLI not installed")


def pdf_with(*attachments: tuple[str, bytes]) -> bytes:
    writer = PdfWriter()
    writer.add_blank_page(width=595, height=842)
    for name, data in attachments:
        writer.add_attachment(name, data)
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


def test_reads_cii() -> None:
    invoice = parse_e_invoice(CII, "pdf")
    assert invoice is not None
    assert (invoice.syntax, invoice.profile, invoice.type_name) == ("cii", "EN 16931", "Rechnung")
    assert invoice.number == "RE-2026-0815"
    assert (invoice.issue_date, invoice.due_date) == ("2026-12-01", "2026-12-31")
    assert invoice.delivery_date == "2026-11-28"
    assert invoice.order_reference == "B-4711"
    assert invoice.seller.name == "Holzhandel Muster GmbH"
    assert (invoice.seller.vat_id, invoice.seller.tax_number) == ("DE123456789", "30/123/45678")
    assert invoice.buyer.street == ["Werkhof 7", "Halle 3"]
    assert invoice.payment.iban == "DE02120300000000202051"
    first, second = invoice.lines
    assert (first.quantity, first.unit, first.adjustment) == ("20.0000", "Stück", "-98.00")
    assert (first.net_amount, first.vat_rate, second.vat_rate) == ("900.00", "19.00", "7.00")
    assert [(t.rate, t.basis, t.amount) for t in invoice.taxes] == [
        ("19.00", "800.00", "152.00"),
        ("7.00", "200.00", "14.00"),
    ]
    totals = invoice.totals
    assert (totals.net, totals.vat, totals.gross) == ("1000.00", "166.00", "1166.00")
    assert (totals.prepaid, totals.due) == ("166.00", "1000.00")
    assert [(a.charge, a.amount, a.reason) for a in invoice.adjustments] == [
        (False, "100.00", "Treuerabatt")
    ]


def test_reads_ubl() -> None:
    invoice = parse_e_invoice(UBL, "xml")
    assert invoice is not None
    assert (invoice.syntax, invoice.profile) == ("ubl", "XRechnung")
    assert (invoice.type_code, invoice.type_name) == ("877", "Schlussrechnung")
    assert (invoice.issue_date, invoice.due_date) == ("2026-12-03", "2027-01-02")
    assert (invoice.period_start, invoice.period_end) == ("2026-11-01", "2026-11-30")
    assert invoice.buyer_reference == "04011000-12345-03"
    assert invoice.preceding_invoices == ["2026-60"]
    assert invoice.seller.name == "Elektro Probe GmbH & Co. KG"
    assert invoice.seller.trading_name == "Elektro Probe"
    assert (invoice.seller.vat_id, invoice.seller.tax_number) == ("DE987654321", "214/5678/1234")
    assert (invoice.payment.iban, invoice.payment.bic) == ("DE02500105170137075030", "INGDDEFF")
    assert (invoice.lines[0].quantity, invoice.lines[0].unit) == ("20", "Std.")
    assert invoice.taxes[0].exemption_reason == "Steuerschuldnerschaft des Leistungsempfängers"
    assert invoice.totals.gross == "1500.00"
    assert invoice.attachments == ["Stundenzettel.pdf"]


def test_reads_zugferd_1() -> None:
    invoice = read_embedded_e_invoice(pdf_with(("ZUGFeRD-invoice.xml", ZUGFERD_1)))
    assert invoice is not None
    assert (invoice.syntax, invoice.profile) == ("cii", "ZUGFeRD 1.0 COMFORT")
    assert (invoice.number, invoice.issue_date, invoice.due_date) == (
        "RK-2016-7",
        "2016-03-01",
        "2016-03-31",
    )
    assert invoice.delivery_date == "2016-02-26"
    assert (invoice.order_reference, invoice.preceding_invoices) == ("B-99", ["RE-2016-3"])
    assert (invoice.seller.name, invoice.seller.vat_id) == ("Holzhandel Muster GmbH", "DE123456789")
    assert invoice.payment.iban == "DE02120300000000202051"
    remark, line = invoice.lines
    assert (remark.name, remark.description) == (None, "Lieferung wie besprochen.")
    assert (line.name, line.quantity, line.unit) == ("Eichenbrett", "10.0000", "Stück")
    assert (line.unit_price, line.net_amount, line.vat_rate) == ("10.0000", "100.00", "19.00")
    assert [(a.charge, a.amount, a.reason) for a in invoice.adjustments] == [
        (False, "5.00", "Rabatt"),
        (True, "15.00", "Fracht"),
    ]
    assert [(t.rate, t.basis, t.amount) for t in invoice.taxes] == [("19.00", "110.00", "20.90")]
    totals = invoice.totals
    assert (totals.lines_net, totals.net, totals.gross) == ("100.00", "110.00", "130.90")


@pytest.mark.parametrize(
    ("guideline", "name"),
    [
        ("urn:ferd:CrossIndustryDocument:invoice:1p0:extended", "ZUGFeRD 1.0 EXTENDED"),
        ("urn:cen.eu:en16931:2017#conformant#urn:factur-x.eu:1p0:extended", "EXTENDED"),
        ("urn:factur-x.eu:1p0:minimum", "MINIMUM"),
        ("urn:zugferd.de:2p0:basicwl", "BASIC WL"),
    ],
)
def test_names_the_profile(guideline: str, name: str) -> None:
    invoice = parse_e_invoice(CII.replace(b"urn:cen.eu:en16931:2017", guideline.encode()), "pdf")
    assert invoice is not None
    assert invoice.profile == name


def test_reads_ubl_credit_note() -> None:
    xml = (
        UBL.replace(b"xsd:Invoice-2", b"xsd:CreditNote-2")
        .replace(b"ubl:Invoice", b"ubl:CreditNote")
        .replace(b"InvoiceTypeCode>877", b"InvoiceTypeCode>381")
        .replace(b"InvoiceTypeCode", b"CreditNoteTypeCode")
        .replace(b"cac:InvoiceLine", b"cac:CreditNoteLine")
        .replace(b"InvoicedQuantity", b"CreditedQuantity")
    )
    invoice = parse_e_invoice(xml, "xml")
    assert invoice is not None
    assert invoice.type_name == "Gutschrift"
    assert invoice.lines[0].quantity == "20"


def test_cash_discount_is_read_from_the_payment_terms() -> None:
    cii = parse_e_invoice(CII, "pdf")
    ubl = parse_e_invoice(UBL, "xml")
    assert cii is not None
    assert ubl is not None
    assert cii.payment.terms == "Zahlbar ohne Abzug bis 31.12.2026."
    assert [(c.percent, c.days, c.until) for c in cii.payment.cash_discounts] == [
        ("2.00", 10, "2026-12-11")
    ]
    assert ubl.payment.terms is None
    assert [(c.percent, c.until, c.basis) for c in ubl.payment.cash_discounts] == [
        ("2.50", "2026-12-17", "1500.00"),
        ("1.00", "2026-12-24", None),
    ]


def test_vat_total_in_the_invoice_currency_wins() -> None:
    xml = CII.replace(
        b'<ram:TaxTotalAmount currencyID="EUR">',
        b'<ram:TaxTotalAmount currencyID="CHF">155.00</ram:TaxTotalAmount>'
        b'<ram:TaxTotalAmount currencyID="EUR">',
    )
    invoice = parse_e_invoice(xml, "pdf")
    assert invoice is not None
    assert invoice.totals.vat == "166.00"


@pytest.mark.parametrize("amount", ["1E999999", "NaN", "1.166,00", "Infinity", "-", ""])
def test_leaves_out_what_is_no_amount(amount: str) -> None:
    invoice = parse_e_invoice(
        CII.replace(b"GrandTotalAmount>1166.00", f"GrandTotalAmount>{amount}".encode()), "pdf"
    )
    assert invoice is not None
    assert invoice.totals.gross is None


def test_leaves_out_an_impossible_date() -> None:
    invoice = parse_e_invoice(CII.replace(b"20261231", b"20261331"), "pdf")
    assert invoice is not None
    assert invoice.due_date is None


@pytest.mark.parametrize(
    "xml",
    [
        b"",
        b"no xml",
        CII[:2000],
        b"<Invoice><ID>1</ID></Invoice>",
        CII.replace(b"<ram:ID>RE-2026-0815</ram:ID>", b""),
        b'<!DOCTYPE x [<!ENTITY a "b">]>' + CII.split(b"?>", 1)[1],
        b'<!DOCTYPE x SYSTEM "file:///etc/passwd">' + CII.split(b"?>", 1)[1],
    ],
)
def test_refuses_broken_foreign_and_unsafe_xml(xml: bytes) -> None:
    assert parse_e_invoice(xml, "xml") is None


def test_finds_the_invoice_among_the_attachments() -> None:
    pdf = pdf_with(("lieferschein.txt", b"x"), ("other.xml", b"<a/>"), ("factur-x.xml", CII))
    invoice = read_embedded_e_invoice(pdf)
    assert invoice is not None
    assert (invoice.number, invoice.container) == ("RE-2026-0815", "pdf")


@pytest.mark.parametrize("pdf", [pdf_with(), pdf_with(("a.xml", b"<a/>")), b"%PDF-1.7 broken"])
def test_other_pdfs_are_no_e_invoice(pdf: bytes) -> None:
    assert read_embedded_e_invoice(pdf) is None


@needs_typst
@pytest.mark.parametrize("xml", [CII, UBL])
def test_page_view_shows_the_invoice(xml: bytes) -> None:
    invoice = parse_e_invoice(xml, "xml")
    assert invoice is not None
    pages = PdfReader(io.BytesIO(render_e_invoice_pdf(invoice))).pages
    text = "\n".join(page.extract_text() for page in pages)
    assert invoice.number in text
    assert invoice.seller.name is not None
    assert invoice.seller.name in text
    if xml == CII:
        assert "1.166,00" in text
        assert "31.12.2026" in text
    else:
        assert '#let, "Anführung" und \\Pfad' in text


@needs_typst
def test_page_view_of_a_minimal_and_of_a_long_invoice() -> None:
    invoice = parse_e_invoice(CII, "xml")
    assert invoice is not None
    bare = parse_e_invoice(
        b'<r:CrossIndustryInvoice xmlns:r="urn:un:unece:uncefact:data:standard:'
        b'CrossIndustryInvoice:100"><r:ExchangedDocument><r:ID>1</r:ID></r:ExchangedDocument>'
        b"</r:CrossIndustryInvoice>",
        "xml",
    )
    assert bare is not None
    assert render_e_invoice_pdf(bare).startswith(b"%PDF")
    long = invoice.model_copy(update={"lines": list(invoice.lines) * 501})
    pages = PdfReader(io.BytesIO(render_e_invoice_pdf(long))).pages
    assert any("2 weitere stehen in der XML-Datei" in page.extract_text() for page in pages)


@needs_typst
def test_xml_is_analysed_on_its_page_view(monkeypatch: pytest.MonkeyPatch) -> None:
    analysed: list[bytes] = []

    def pipeline(content: bytes, mime_type: str, **_: object) -> ExtractionResult:
        assert mime_type == "application/pdf"
        analysed.append(content)
        guess = ExtractedField(key="vendor", value="Rechnungssteller", confidence=0.97)
        return ExtractionResult(text="Rechnung", fields=[], field_suggestions=[guess])

    monkeypatch.setattr(extract_module, "extract_with_cpu_pipeline", pipeline)
    result = extract_module.extract_document(UBL, "text/xml; charset=utf-8", engine="pipeline")
    assert result.preview_pdf == analysed[0]
    assert result.e_invoice is not None
    assert (result.e_invoice.number, result.e_invoice.container) == ("2026-77", "xml")
    # What the invoice states replaces what its page looks like.
    stated = {f.key: f.value for f in result.field_suggestions or []}
    assert stated["vendor"] == "Elektro Probe GmbH & Co. KG"
    assert (stated["date"], stated["amount"]) == ("2026-12-03", "1500.00")


def test_xml_that_is_no_invoice_fails_for_good() -> None:
    # ValueError is a permanent failure: a retry would read the same file.
    with pytest.raises(ValueError, match="e-invoice"):
        extract_module.extract_document(b"<a/>", "application/xml")


def test_invoice_survives_the_child_process() -> None:
    result = ExtractionResult(text="", fields=[], e_invoice=parse_e_invoice(CII, "pdf"))
    wire = json.loads(json.dumps(extraction_result_to_wire(result)))
    assert extraction_result_from_wire(wire).e_invoice == result.e_invoice
