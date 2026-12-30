# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""The official rules: which apply to an invoice, and what comes out of them.

The rule files are fetched by `scripts/ci/install-einvoice-rules.py`; without them the tests
that need them are skipped, except in CI.
"""

from __future__ import annotations

import os
from pathlib import Path

import pytest

from docuvate_worker.application.validate_e_invoice import validate_stored_e_invoice
from docuvate_worker.domain.e_invoice import EInvoice, EInvoiceValidation
from docuvate_worker.infrastructure.e_invoice.parse import parse_e_invoice
from docuvate_worker.infrastructure.e_invoice.rule_sets import rule_sets
from docuvate_worker.infrastructure.e_invoice.validate import RULES_DIR_ENV, rules_dir, validate

FIXTURES = Path(__file__).parent / "fixtures" / "e_invoice"
CII = (FIXTURES / "cii.xml").read_bytes()
UBL = (FIXTURES / "ubl.xml").read_bytes()
ZUGFERD_1 = (FIXTURES / "zugferd1.xml").read_bytes()
EN16931 = "urn:cen.eu:en16931:2017"
XRECHNUNG = f"{EN16931}#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0"
PEPPOL = f"{EN16931}#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0"

needs_rules = pytest.mark.skipif(
    not rules_dir().is_dir() and not os.environ.get("CI"), reason="e-invoice rules not installed"
)


def _invoice(guideline: str | None, syntax: str = "cii", **more: object) -> EInvoice:
    return EInvoice.model_validate(
        {"syntax": syntax, "container": "xml", "number": "1", "guideline": guideline, **more}
    )


@pytest.mark.parametrize(
    ("invoice", "names"),
    [
        (_invoice(EN16931), ["EN 16931 1.3.17"]),
        (_invoice(EN16931, container="pdf"), ["ZUGFeRD 2.5.2 EN16931"]),
        (_invoice(EN16931, "ubl", container="pdf"), ["EN 16931 1.3.17"]),
        (_invoice(XRECHNUNG, "ubl"), ["EN 16931 1.3.16", "XRechnung 3.0 (2.6.0)"]),
        (_invoice(PEPPOL, "ubl"), ["EN 16931 (Peppol)", "Peppol BIS Billing 2026.11"]),
        (_invoice("urn:factur-x.eu:1p0:basicwl"), ["ZUGFeRD 2.5.2 BASIC WL"]),
        (
            _invoice(f"{EN16931}#conformant#urn:factur-x.eu:1p0:extended", issue_date="2027-01-04"),
            ["ZUGFeRD 2.6 EXTENDED"],
        ),
        (_invoice(f"{EN16931}#compliant#urn:example:cius"), ["EN 16931 1.3.17"]),
    ],
)
def test_chooses_the_rules_from_the_guideline(invoice: EInvoice, names: list[str]) -> None:
    chosen = rule_sets(invoice, credit_note=False)
    assert chosen is not None
    assert [name for name, _ in chosen.schematron] == names


@pytest.mark.parametrize(
    ("guideline", "reason"),
    [
        (None, "unsupportedProfile"),
        (f"{EN16931}#conformant#urn:example:extension", "unsupportedProfile"),
        ("urn:ferd:CrossIndustryDocument:invoice:1p0:comfort", "outdatedFormat"),
    ],
)
def test_says_when_no_rules_apply(guideline: str | None, reason: str) -> None:
    checked = validate(_invoice(guideline), CII).validation
    assert checked == EInvoiceValidation.model_validate({"status": "notChecked", "reason": reason})


def test_does_not_run_on_huge_invoices() -> None:
    lines = [{}] * 5_001
    checked = validate(_invoice(EN16931, lines=lines), CII).validation
    assert checked is not None
    assert checked.reason == "tooLarge"


def _check(xml: bytes, container: str = "xml") -> EInvoiceValidation:
    invoice = parse_e_invoice(xml, "pdf" if container == "pdf" else "xml")
    assert invoice is not None
    checked = validate(invoice, xml).validation
    assert checked is not None
    return checked


def test_missing_rules_do_not_cost_the_invoice(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setenv(RULES_DIR_ENV, str(tmp_path))
    checked = _check(CII)
    assert (checked.status, checked.reason) == ("notChecked", "failed")


@needs_rules
def test_accepts_a_correct_invoice() -> None:
    checked = _check(CII)
    assert (checked.status, checked.errors, checked.findings) == ("valid", 0, [])
    assert checked.rule_sets == ["XML-Schema", "EN 16931 1.3.17"]


@needs_rules
def test_reports_a_wrong_total_with_its_rule() -> None:
    wrong = CII.replace(b"<ram:GrandTotalAmount>", b"<ram:GrandTotalAmount>1")
    checked = _check(wrong)
    assert checked.status == "invalid"
    assert "BR-CO-15" in [finding.rule for finding in checked.findings]
    assert checked.errors == len([f for f in checked.findings if f.severity == "error"])


@needs_rules
def test_reports_what_the_xml_schema_refuses() -> None:
    wrong = CII.replace(b"<ram:TypeCode>380", b"<ram:Unknown/><ram:TypeCode>380", 1)
    checked = _check(wrong)
    assert checked.status == "invalid"
    assert {finding.rule for finding in checked.findings} == {"XSD"}
    assert "Unknown" in checked.findings[0].message


@needs_rules
@pytest.mark.parametrize(
    ("xml", "guideline", "container"),
    [
        (CII, XRECHNUNG, "xml"),
        (CII, EN16931, "pdf"),
        (CII, "urn:factur-x.eu:1p0:minimum", "pdf"),
        (CII, f"{EN16931}#conformant#urn:factur-x.eu:1p0:extended", "pdf"),
        (UBL, XRECHNUNG, "xml"),
        (UBL, PEPPOL, "xml"),
    ],
)
def test_every_shipped_rule_set_runs(xml: bytes, guideline: str, container: str) -> None:
    invoice = parse_e_invoice(xml, "pdf" if container == "pdf" else "xml")
    assert invoice is not None
    old = invoice.guideline or ""
    checked = _check(xml.replace(f">{old}<".encode(), f">{guideline}<".encode()), container)
    assert checked.status in ("valid", "invalid"), checked


@needs_rules
def test_checks_a_stored_file() -> None:
    result = validate_stored_e_invoice(CII, "application/xml")
    assert result is not None
    assert result.status == "valid"


def test_a_stored_file_without_an_invoice_has_no_result() -> None:
    assert validate_stored_e_invoice(b"<note/>", "text/xml") is None
    assert validate_stored_e_invoice(b"hello", "text/plain") is None


@pytest.mark.parametrize(
    ("guideline", "syntax", "rule", "severity"),
    [
        (XRECHNUNG, "ubl", "BR-CL-23", "warning"),
        (XRECHNUNG, "cii", "CII-SR-465", "error"),
        (XRECHNUNG, "ubl", "BR-CL-10", None),
        (
            f"{XRECHNUNG}#conformant#urn:xeinkauf.de:kosit:extension:xrechnung_3.0",
            "cii",
            "BR-CL-10",
            "warning",
        ),
        (EN16931, "ubl", "BR-CL-23", None),
    ],
)
def test_rates_xrechnung_rules_as_kosit_does(
    guideline: str, syntax: str, rule: str, severity: str | None
) -> None:
    chosen = rule_sets(_invoice(guideline, syntax), credit_note=False)
    assert chosen is not None
    assert chosen.levels.get(rule) == severity


@needs_rules
def test_an_unknown_unit_does_not_make_an_xrechnung_invalid() -> None:
    xml = CII.replace(f">{EN16931}<".encode(), f">{XRECHNUNG}<".encode())
    checked = _check(xml.replace(b'unitCode="H87"', b'unitCode="XXXX"'))
    unit = [finding for finding in checked.findings if finding.rule == "BR-CL-23"]
    assert [finding.severity for finding in unit] == ["warning"]
