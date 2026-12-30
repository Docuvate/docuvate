# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Which official rules an invoice has to meet, from the guideline it names (BT-24).

Paths are relative to the directory `scripts/ci/install-einvoice-rules.py` fills.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

from docuvate_worker.domain.e_invoice import EInvoice

_EN16931 = "urn:cen.eu:en16931:2017"
_PEPPOL = "urn:fdc:peppol.eu:2017:poacc:billing:3"
_ZUGFERD_1 = "urn:ferd:crossindustrydocument:invoice:1p0"
_FACTUR_X = "factur-x.eu:1p0:"
_ZUGFERD_2_6_FROM = "2027-01-04"
_FACTUR_X_PROFILES = {
    "minimum": "MINIMUM",
    "basicwl": "BASIC-WL",
    "basic": "BASIC",
    "extended": "EXTENDED",
}


Severity = Literal["error", "warning"]

# KoSIT's validator configuration for XRechnung (2026-08-31, scenarios.xml) rates some rules
# differently than their Schematron does. "information" there is a warning here.
_CODE_LISTS = ("BR-CL-10", "BR-CL-11", "BR-CL-21", "BR-CL-24", "BR-CL-25", "BR-CL-26")
_CII_XRECHNUNG: dict[str, Severity] = {
    "CII-SR-452": "error",
    "CII-SR-453": "error",
    "CII-SR-454": "error",
    "CII-SR-465": "error",
    "CII-SR-466": "error",
    "CII-SR-475": "warning",
    "CII-SR-476": "warning",
}


def _xrechnung_levels(guideline: str, syntax: str, *, credit_note: bool) -> dict[str, Severity]:
    levels: dict[str, Severity] = {"BR-CL-21": "warning", "BR-CL-23": "warning"}
    cvd = "urn:xeinkauf.de:kosit:xrechnung:cvd" in guideline
    if syntax == "cii":
        levels.update(_CII_XRECHNUNG)
    elif cvd or not credit_note:
        levels["UBL-CR-646"] = "error"
    if cvd:
        levels["BR-CL-13"] = "warning"
    elif "urn:xeinkauf.de:kosit:extension:" in guideline:
        levels.update(dict.fromkeys(_CODE_LISTS, "warning"))
        if syntax == "ubl":
            levels.update(dict.fromkeys(("BR-CO-16", "UBL-CR-470", "UBL-CR-646"), "warning"))
    return levels


@dataclass(frozen=True)
class RuleSets:
    schema: str
    # (name shown to the reader, XSLT compiled from Schematron)
    schematron: tuple[tuple[str, str], ...]
    # Rules whose severity differs from what their Schematron says.
    levels: dict[str, Severity] = field(default_factory=dict[str, Severity])


def _norm_schema(invoice: EInvoice, credit_note: bool) -> str:
    if invoice.syntax == "cii":
        return "xsd/cii/data/standard/CrossIndustryInvoice_100pD16B.xsd"
    kind = "CreditNote" if credit_note else "Invoice"
    return f"xsd/ubl/maindoc/UBL-{kind}-2.1.xsd"


def _cen(syntax: str, version: str) -> tuple[str, str]:
    path = f"schematron/cen/{version}/{syntax}/EN16931-{syntax.upper()}-validation.xslt"
    return f"EN 16931 {version}", path


def _factur_x(invoice: EInvoice, profile: str) -> RuleSets:
    version = "2.6" if (invoice.issue_date or "") >= _ZUGFERD_2_6_FROM else "2.5.2"
    stem = f"FACTUR-X_{profile}"
    return RuleSets(
        f"xsd/zugferd/{version}/{profile.replace('-', '').lower()}/{stem}.xsd",
        (
            (
                f"ZUGFeRD {version} {profile.replace('-', ' ')}",
                f"schematron/zugferd/{version}/{stem}.xslt",
            ),
        ),
    )


def unchecked_reason(invoice: EInvoice) -> str:
    outdated = (invoice.guideline or "").lower().startswith(_ZUGFERD_1)
    return "outdatedFormat" if outdated else "unsupportedProfile"


def rule_sets(invoice: EInvoice, *, credit_note: bool) -> RuleSets | None:
    """None when the invoice names no guideline whose rules are shipped."""
    guideline = (invoice.guideline or "").lower()
    syntax = invoice.syntax
    schema = _norm_schema(invoice, credit_note)
    if "xrechnung_3.0" in guideline:
        xrechnung = f"schematron/xrechnung/XRechnung-{syntax.upper()}-validation.xslt"
        # KoSIT releases XRechnung together with one version of the CEN rules.
        return RuleSets(
            schema,
            (_cen(syntax, "1.3.16"), ("XRechnung 3.0 (2.6.0)", xrechnung)),
            _xrechnung_levels(guideline, syntax, credit_note=credit_note),
        )
    if _PEPPOL in guideline and syntax == "ubl":
        return RuleSets(
            schema,
            (
                ("EN 16931 (Peppol)", "schematron/peppol/CEN-EN16931-UBL.xslt"),
                ("Peppol BIS Billing 2026.11", "schematron/peppol/PEPPOL-EN16931-UBL.xslt"),
            ),
        )
    if syntax == "cii":
        if _FACTUR_X in guideline:
            profile = _FACTUR_X_PROFILES.get(guideline.rsplit(":", 1)[1])
            return _factur_x(invoice, profile) if profile else None
        # The EN 16931 profile of ZUGFeRD names the norm itself.
        if guideline == _EN16931 and invoice.container == "pdf":
            return _factur_x(invoice, "EN16931")
    # An extension may break the rules of the norm on purpose.
    if guideline.startswith(_EN16931) and "#conformant#" not in guideline:
        return RuleSets(schema, (_cen(syntax, "1.3.17"),))
    return None
