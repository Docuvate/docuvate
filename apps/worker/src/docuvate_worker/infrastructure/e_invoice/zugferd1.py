# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""ZUGFeRD 1.0 (2014) in the element names of today's CII, so one parser reads both."""

from __future__ import annotations

from xml.etree.ElementTree import Element

ZUGFERD_1_ROOT = "{urn:ferd:CrossIndustryDocument:invoice:1p0}CrossIndustryDocument"

_SUMS = "SpecifiedTradeSettlementMonetarySummation"
_RENAMED = {
    "SpecifiedExchangedDocumentContext": "ExchangedDocumentContext",
    "HeaderExchangedDocument": "ExchangedDocument",
    "SpecifiedSupplyChainTradeTransaction": "SupplyChainTradeTransaction",
    "ApplicableSupplyChainTradeAgreement": "ApplicableHeaderTradeAgreement",
    "ApplicableSupplyChainTradeDelivery": "ApplicableHeaderTradeDelivery",
    "ApplicableSupplyChainTradeSettlement": "ApplicableHeaderTradeSettlement",
    "SpecifiedSupplyChainTradeAgreement": "SpecifiedLineTradeAgreement",
    "SpecifiedSupplyChainTradeDelivery": "SpecifiedLineTradeDelivery",
    "SpecifiedSupplyChainTradeSettlement": "SpecifiedLineTradeSettlement",
    "ApplicablePercent": "RateApplicablePercent",
}
# UNTDID 1153: the number of the invoice this one corrects.
_PRECEDING_INVOICE = "OI"


def _name(node: Element) -> str:
    return node.tag.rpartition("}")[2]


def _child_text(node: Element, name: str) -> str:
    return next(((c.text or "").strip() for c in node if _name(c) == name), "")


def as_cii(root: Element) -> Element:
    """Renames in place; what kept its name stays as it is."""
    for parent in list(root.iter()):
        name = _name(parent)
        for child in parent:
            child_name = _name(child)
            if child_name in _RENAMED:
                child.tag = _RENAMED[child_name]
            elif child_name == _SUMS:
                level = "Header" if name == "ApplicableHeaderTradeSettlement" else "Line"
                child.tag = f"SpecifiedTradeSettlement{level}MonetarySummation"
            elif child_name == "ID" and name.endswith("ReferencedDocument"):
                child.tag = "IssuerAssignedID"
        if name == "ApplicableHeaderTradeAgreement":
            _move_preceding_invoices(root, parent)
    return root


def _move_preceding_invoices(root: Element, agreement: Element) -> None:
    """Version 1.0 names the corrected invoice among the other documents of the agreement."""
    settlement = next((n for n in root.iter() if _name(n) in _SETTLEMENT), None)
    for node in list(agreement):
        if (
            settlement is not None
            and _name(node) == "AdditionalReferencedDocument"
            and _child_text(node, "TypeCode") == _PRECEDING_INVOICE
        ):
            agreement.remove(node)
            node.tag = "InvoiceReferencedDocument"
            settlement.append(node)


_SETTLEMENT = {"ApplicableSupplyChainTradeSettlement", "ApplicableHeaderTradeSettlement"}
