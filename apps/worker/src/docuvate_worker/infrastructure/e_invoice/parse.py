# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Reads e-invoice XML in the two syntaxes of EN 16931: UN/CEFACT CII and OASIS UBL.

ZUGFeRD, Factur-X, XRechnung and Peppol BIS all use one of them. ZUGFeRD 1.0 is older than the norm;
its elements are renamed to their CII successors first. The file comes from a stranger:
a DTD or entity is refused, and a value that is no number or date is left out.
"""

from __future__ import annotations

import re
from collections.abc import Iterable
from datetime import date, timedelta
from decimal import Decimal
from typing import Literal
from xml.etree.ElementTree import Element, ParseError

from defusedxml.common import DefusedXmlException
from defusedxml.ElementTree import fromstring

from docuvate_worker.domain.e_invoice import (
    EInvoice,
    EInvoiceAdjustment,
    EInvoiceCashDiscount,
    EInvoiceLine,
    EInvoiceParty,
    EInvoicePayment,
    EInvoiceTax,
    EInvoiceTotals,
)
from docuvate_worker.infrastructure.e_invoice.codes import (
    INVOICE_TYPES,
    PAYMENT_MEANS,
    UNITS,
    profile_name,
)
from docuvate_worker.infrastructure.e_invoice.zugferd1 import ZUGFERD_1_ROOT, as_cii

Container = Literal["pdf", "xml"]

_CII_ROOT = "{urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100}CrossIndustryInvoice"
_UBL_INVOICE = "{urn:oasis:names:specification:ubl:schema:xsd:Invoice-2}Invoice"
_UBL_CREDIT_NOTE = "{urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2}CreditNote"

_TEXT_MAX = 10_000
# Bounded length: Decimal would expand an exponent such as 1E999999 to a million digits.
_DECIMAL = re.compile(r"[+-]?(\d{1,24}(\.\d{0,12})?|\.\d{1,12})")
_DAYS = re.compile(r"\d{1,4}", re.ASCII)
# Cash discount as XRechnung writes it into the payment terms (BT-20), one per line.
_SKONTO = re.compile(
    r"^#SKONTO#TAGE=(\d{1,4})#PROZENT=(\d{1,3}\.\d{2})"
    r"(?:#BASISBETRAG=(-?\d{1,20}\.\d{2}))?#[ \t]*$",
    re.MULTILINE,
)


def _path(path: str) -> str:
    """A>B in any namespace. The check for model names would take A/B for one."""
    return "/".join(f"{{*}}{part}" if part[0].isalpha() else part for part in path.split(">"))


def _all(node: Element | None, path: str) -> list[Element]:
    return [] if node is None else node.findall(_path(path))


def _one(node: Element | None, path: str) -> Element | None:
    return None if node is None else node.find(_path(path))


def _own_text(node: Element | None) -> str | None:
    text = (node.text or "").strip() if node is not None else ""
    return text[:_TEXT_MAX] or None


def _text(node: Element | None, *paths: str) -> str | None:
    """Text of the first path that has any."""
    for path in paths:
        for found in _all(node, path):
            if text := _own_text(found):
                return text
    return None


def _texts(node: Element | None, path: str) -> list[str]:
    return [text for found in _all(node, path) if (text := _own_text(found))]


def _decimal(text: str | None) -> str | None:
    return format(Decimal(text), "f") if text and _DECIMAL.fullmatch(text) else None


def _number(node: Element | None, *paths: str) -> str | None:
    return _decimal(_text(node, *paths))


def _sum(values: Iterable[tuple[bool, str | None]]) -> str | None:
    """Surcharges minus discounts; None when there are none."""
    signed = [Decimal(value) * (1 if charge else -1) for charge, value in values if value]
    return format(sum(signed, Decimal(0)), "f") if signed else None


def _iso_date(text: str | None) -> str | None:
    """yyyy-mm-dd (UBL, possibly with a time zone) or yyyymmdd (CII format 102)."""
    match = re.match(r"(\d{4})-?(\d{2})-?(\d{2})(?!\d)", text or "")
    if match is None:
        return None
    try:
        return date(int(match[1]), int(match[2]), int(match[3])).isoformat()
    except ValueError:
        return None


def _date(node: Element | None, *paths: str) -> str | None:
    return _iso_date(_text(node, *paths))


def _unit(code: str | None) -> str | None:
    return UNITS.get(code, code) if code else None


def _in_currency(nodes: list[Element], currency: str | None) -> Element | None:
    """The amount in the invoice's currency; a second one may state the tax in another."""
    return next(
        (n for n in nodes if n.get("currencyID") == currency),
        next((n for n in nodes if not n.get("currencyID")), None),
    )


def _cash_discount(
    percent: str, days: int, basis: str | None, issue_date: str | None
) -> EInvoiceCashDiscount:
    until = None
    if issue_date:
        try:
            until = (date.fromisoformat(issue_date) + timedelta(days=days)).isoformat()
        except OverflowError:
            until = None
    return EInvoiceCashDiscount(percent=percent, days=days, until=until, basis=basis)


def _terms(
    texts: list[str], issue_date: str | None
) -> tuple[str | None, list[EInvoiceCashDiscount]]:
    """The payment terms people read, and the cash discounts written into them."""
    joined = "\n".join(texts)
    discounts = [
        _cash_discount(m[2], int(m[1]), m[3], issue_date) for m in _SKONTO.finditer(joined)
    ]
    return _SKONTO.sub("", joined).strip() or None, discounts


def _account(number: str | None) -> str | None:
    """Some programs write an IBAN in groups, as on paper."""
    return "".join(number.split()) if number else None


def _means(codes: list[str]) -> str | None:
    return PAYMENT_MEANS.get(codes[0], f"Code {codes[0]}") if codes else None


# --- UN/CEFACT CII ---------------------------------------------------------------------------


def _cii_party(node: Element | None) -> EInvoiceParty:
    ids = {i.get("schemeID"): _own_text(i) for i in _all(node, "SpecifiedTaxRegistration>ID")}
    contact = _one(node, "DefinedTradeContact")
    address = _one(node, "PostalTradeAddress")
    return EInvoiceParty(
        name=_text(node, "Name"),
        trading_name=_text(node, "SpecifiedLegalOrganization>TradingBusinessName"),
        street=[
            text for part in ("LineOne", "LineTwo", "LineThree") if (text := _text(address, part))
        ],
        postal_code=_text(address, "PostcodeCode"),
        city=_text(address, "CityName"),
        country=_text(address, "CountryID"),
        vat_id=ids.get("VA"),
        tax_number=ids.get("FC"),
        contact=_text(contact, "PersonName", "DepartmentName"),
        phone=_text(contact, "TelephoneUniversalCommunication>CompleteNumber"),
        email=_text(contact, "EmailURIUniversalCommunication>URIID"),
    )


def _cii_is_charge(node: Element) -> bool:
    return _text(node, "ChargeIndicator>Indicator") == "true"


def _cii_adjustments(settlement: Element | None) -> list[EInvoiceAdjustment]:
    allowances = [
        EInvoiceAdjustment(charge=_cii_is_charge(n), amount=amount, reason=_text(n, "Reason"))
        for n in _all(settlement, "SpecifiedTradeAllowanceCharge")
        if (amount := _number(n, "ActualAmount"))
    ]
    # Freight and the like have an element of their own in ZUGFeRD 1.0 and EXTENDED.
    freight = [
        EInvoiceAdjustment(charge=True, amount=amount, reason=_text(n, "Description"))
        for n in _all(settlement, "SpecifiedLogisticsServiceCharge")
        if (amount := _number(n, "AppliedAmount"))
    ]
    return allowances + freight


def _cii_line(node: Element) -> EInvoiceLine:
    price = _one(node, "SpecifiedLineTradeAgreement>NetPriceProductTradePrice")
    quantity = _one(node, "SpecifiedLineTradeDelivery>BilledQuantity")
    settlement = _one(node, "SpecifiedLineTradeSettlement")
    return EInvoiceLine(
        id=_text(node, "AssociatedDocumentLineDocument>LineID"),
        name=_text(node, "SpecifiedTradeProduct>Name"),
        # A line can be a remark only.
        description=_text(
            node,
            "SpecifiedTradeProduct>Description",
            "AssociatedDocumentLineDocument>IncludedNote>Content",
        ),
        item_number=_text(node, "SpecifiedTradeProduct>SellerAssignedID"),
        quantity=_decimal(_own_text(quantity)),
        unit=_unit(quantity.get("unitCode") if quantity is not None else None),
        unit_price=_number(price, "ChargeAmount"),
        price_quantity=_number(price, "BasisQuantity"),
        adjustment=_sum(
            (_cii_is_charge(a), _number(a, "ActualAmount"))
            for a in _all(settlement, "SpecifiedTradeAllowanceCharge")
        ),
        net_amount=_number(
            settlement, "SpecifiedTradeSettlementLineMonetarySummation>LineTotalAmount"
        ),
        vat_rate=_number(settlement, "ApplicableTradeTax>RateApplicablePercent"),
    )


def _cii_payment(settlement: Element | None, issue_date: str | None) -> EInvoicePayment:
    terms_nodes = _all(settlement, "SpecifiedTradePaymentTerms")
    terms, discounts = _terms(
        [text for t in terms_nodes for text in _texts(t, "Description")], issue_date
    )
    # The EXTENDED profile has elements of its own for a cash discount.
    for node in _all(settlement, "SpecifiedTradePaymentTerms>ApplicableTradePaymentDiscountTerms"):
        period = _one(node, "BasisPeriodMeasure")
        percent = _number(node, "CalculationPercent")
        days = _own_text(period) or ""
        if (
            percent
            and period is not None
            and period.get("unitCode") == "DAY"
            and _DAYS.fullmatch(days)
        ):
            basis = _number(node, "BasisAmount")
            discounts.append(_cash_discount(percent, int(days), basis, issue_date))
    means = "SpecifiedTradeSettlementPaymentMeans"
    account = f"{means}>PayeePartyCreditorFinancialAccount"
    return EInvoicePayment(
        means=_means(_texts(settlement, f"{means}>TypeCode")),
        iban=_account(_text(settlement, f"{account}>IBANID", f"{account}>ProprietaryID")),
        bic=_text(settlement, f"{means}>PayeeSpecifiedCreditorFinancialInstitution>BICID"),
        account_name=_text(settlement, f"{account}>AccountName"),
        reference=_text(settlement, "PaymentReference"),
        mandate_reference=_text(settlement, "SpecifiedTradePaymentTerms>DirectDebitMandateID"),
        terms=terms,
        cash_discounts=discounts,
    )


def _parse_cii(root: Element, container: Container) -> EInvoice | None:
    document = _one(root, "ExchangedDocument")
    transaction = _one(root, "SupplyChainTradeTransaction")
    agreement = _one(transaction, "ApplicableHeaderTradeAgreement")
    delivery = _one(transaction, "ApplicableHeaderTradeDelivery")
    settlement = _one(transaction, "ApplicableHeaderTradeSettlement")
    sums = _one(settlement, "SpecifiedTradeSettlementHeaderMonetarySummation")
    number = _text(document, "ID")
    if number is None:
        return None
    currency = _text(settlement, "InvoiceCurrencyCode")
    guideline = _text(
        root, "ExchangedDocumentContext>GuidelineSpecifiedDocumentContextParameter>ID"
    )
    type_code = _text(document, "TypeCode")
    issue_date = _date(document, "IssueDateTime>DateTimeString")
    period = "BillingSpecifiedPeriod"
    return EInvoice(
        syntax="cii",
        container=container,
        guideline=guideline,
        profile=profile_name(guideline),
        type_code=type_code,
        type_name=INVOICE_TYPES.get(type_code or "", type_code),
        number=number,
        issue_date=issue_date,
        due_date=_date(settlement, "SpecifiedTradePaymentTerms>DueDateDateTime>DateTimeString"),
        delivery_date=_date(
            delivery, "ActualDeliverySupplyChainEvent>OccurrenceDateTime>DateTimeString"
        ),
        period_start=_date(settlement, f"{period}>StartDateTime>DateTimeString"),
        period_end=_date(settlement, f"{period}>EndDateTime>DateTimeString"),
        currency=currency,
        buyer_reference=_text(agreement, "BuyerReference"),
        order_reference=_text(agreement, "BuyerOrderReferencedDocument>IssuerAssignedID"),
        contract_reference=_text(agreement, "ContractReferencedDocument>IssuerAssignedID"),
        project_reference=_text(agreement, "SpecifiedProcuringProject>ID"),
        preceding_invoices=_texts(settlement, "InvoiceReferencedDocument>IssuerAssignedID"),
        notes=_texts(document, "IncludedNote>Content"),
        seller=_cii_party(_one(agreement, "SellerTradeParty")),
        buyer=_cii_party(_one(agreement, "BuyerTradeParty")),
        tax_representative_vat_id=_cii_party(
            _one(agreement, "SellerTaxRepresentativeTradeParty")
        ).vat_id,
        payee=_text(settlement, "PayeeTradeParty>Name"),
        payment=_cii_payment(settlement, issue_date),
        lines=[_cii_line(n) for n in _all(transaction, "IncludedSupplyChainTradeLineItem")],
        adjustments=_cii_adjustments(settlement),
        taxes=[
            EInvoiceTax(
                category=_text(n, "CategoryCode"),
                rate=_number(n, "RateApplicablePercent"),
                basis=_number(n, "BasisAmount"),
                amount=_number(n, "CalculatedAmount"),
                exemption_reason=_text(n, "ExemptionReason", "ExemptionReasonCode"),
            )
            for n in _all(settlement, "ApplicableTradeTax")
        ],
        totals=EInvoiceTotals(
            lines_net=_number(sums, "LineTotalAmount"),
            net=_number(sums, "TaxBasisTotalAmount"),
            vat=_decimal(_own_text(_in_currency(_all(sums, "TaxTotalAmount"), currency))),
            gross=_number(sums, "GrandTotalAmount"),
            prepaid=_number(sums, "TotalPrepaidAmount"),
            rounding=_number(sums, "RoundingAmount"),
            due=_number(sums, "DuePayableAmount"),
        ),
        attachments=[
            name
            for n in _all(agreement, "AdditionalReferencedDocument")
            if _one(n, "AttachmentBinaryObject") is not None
            and (name := _text(n, "Name", "IssuerAssignedID"))
        ],
    )


# --- OASIS UBL -------------------------------------------------------------------------------


def _ubl_party(node: Element | None) -> EInvoiceParty:
    party = _one(node, "Party")
    address = _one(party, "PostalAddress")
    # XRechnung states the VAT id with the scheme VAT and the tax number with any other scheme.
    ids = {
        "vat" if _text(t, "TaxScheme>ID") == "VAT" else "other": _text(t, "CompanyID")
        for t in _all(party, "PartyTaxScheme")
    }
    name = _text(party, "PartyLegalEntity>RegistrationName")
    trading_name = _text(party, "PartyName>Name")
    return EInvoiceParty(
        name=name or trading_name,
        trading_name=trading_name if name and trading_name != name else None,
        street=[
            text
            for part in ("StreetName", "AdditionalStreetName", "AddressLine>Line")
            if (text := _text(address, part))
        ],
        postal_code=_text(address, "PostalZone"),
        city=_text(address, "CityName"),
        country=_text(address, "Country>IdentificationCode"),
        vat_id=ids.get("vat"),
        tax_number=ids.get("other"),
        contact=_text(party, "Contact>Name"),
        phone=_text(party, "Contact>Telephone"),
        email=_text(party, "Contact>ElectronicMail"),
    )


def _ubl_is_charge(node: Element) -> bool:
    return _text(node, "ChargeIndicator") == "true"


def _ubl_line(node: Element, quantity_tag: str) -> EInvoiceLine:
    quantity = _one(node, quantity_tag)
    return EInvoiceLine(
        id=_text(node, "ID"),
        name=_text(node, "Item>Name"),
        description=_text(node, "Item>Description"),
        item_number=_text(node, "Item>SellersItemIdentification>ID"),
        quantity=_decimal(_own_text(quantity)),
        unit=_unit(quantity.get("unitCode") if quantity is not None else None),
        unit_price=_number(node, "Price>PriceAmount"),
        price_quantity=_number(node, "Price>BaseQuantity"),
        adjustment=_sum(
            (_ubl_is_charge(a), _number(a, "Amount")) for a in _all(node, "AllowanceCharge")
        ),
        net_amount=_number(node, "LineExtensionAmount"),
        vat_rate=_number(node, "Item>ClassifiedTaxCategory>Percent"),
    )


def _ubl_payment(root: Element, issue_date: str | None) -> EInvoicePayment:
    terms, discounts = _terms(_texts(root, "PaymentTerms>Note"), issue_date)
    account = "PaymentMeans>PayeeFinancialAccount"
    return EInvoicePayment(
        means=_means(_texts(root, "PaymentMeans>PaymentMeansCode")),
        iban=_account(_text(root, f"{account}>ID")),
        bic=_text(root, f"{account}>FinancialInstitutionBranch>ID"),
        account_name=_text(root, f"{account}>Name"),
        reference=_text(root, "PaymentMeans>PaymentID"),
        mandate_reference=_text(root, "PaymentMeans>PaymentMandate>ID"),
        terms=terms,
        cash_discounts=discounts,
    )


def _parse_ubl(root: Element, container: Container) -> EInvoice | None:
    number = _text(root, "ID")
    if number is None:
        return None
    credit_note = root.tag == _UBL_CREDIT_NOTE
    kind = "CreditNote" if credit_note else "Invoice"
    currency = _text(root, "DocumentCurrencyCode")
    guideline = _text(root, "CustomizationID")
    type_code = _text(root, f"{kind}TypeCode")
    issue_date = _date(root, "IssueDate")
    sums = _one(root, "LegalMonetaryTotal")
    return EInvoice(
        syntax="ubl",
        container=container,
        guideline=guideline,
        profile=profile_name(guideline),
        type_code=type_code,
        type_name=INVOICE_TYPES.get(type_code or "", type_code),
        number=number,
        issue_date=issue_date,
        due_date=_date(root, "DueDate", "PaymentMeans>PaymentDueDate"),
        delivery_date=_date(root, "Delivery>ActualDeliveryDate"),
        period_start=_date(root, "InvoicePeriod>StartDate"),
        period_end=_date(root, "InvoicePeriod>EndDate"),
        currency=currency,
        buyer_reference=_text(root, "BuyerReference"),
        order_reference=_text(root, "OrderReference>ID"),
        contract_reference=_text(root, "ContractDocumentReference>ID"),
        project_reference=_text(root, "ProjectReference>ID"),
        preceding_invoices=_texts(root, "BillingReference>InvoiceDocumentReference>ID"),
        notes=_texts(root, "Note"),
        seller=_ubl_party(_one(root, "AccountingSupplierParty")),
        buyer=_ubl_party(_one(root, "AccountingCustomerParty")),
        tax_representative_vat_id=_text(root, "TaxRepresentativeParty>PartyTaxScheme>CompanyID"),
        payee=_text(root, "PayeeParty>PartyName>Name"),
        payment=_ubl_payment(root, issue_date),
        lines=[
            _ubl_line(n, "CreditedQuantity" if credit_note else "InvoicedQuantity")
            for n in _all(root, f"{kind}Line")
        ],
        adjustments=[
            EInvoiceAdjustment(
                charge=_ubl_is_charge(n),
                amount=amount,
                reason=_text(n, "AllowanceChargeReason"),
            )
            for n in _all(root, "AllowanceCharge")
            if (amount := _number(n, "Amount"))
        ],
        taxes=[
            EInvoiceTax(
                category=_text(n, "TaxCategory>ID"),
                rate=_number(n, "TaxCategory>Percent"),
                basis=_number(n, "TaxableAmount"),
                amount=_number(n, "TaxAmount"),
                exemption_reason=_text(
                    n, "TaxCategory>TaxExemptionReason", "TaxCategory>TaxExemptionReasonCode"
                ),
            )
            for n in _all(root, "TaxTotal>TaxSubtotal")
        ],
        totals=EInvoiceTotals(
            lines_net=_number(sums, "LineExtensionAmount"),
            net=_number(sums, "TaxExclusiveAmount"),
            vat=_decimal(_own_text(_in_currency(_all(root, "TaxTotal>TaxAmount"), currency))),
            gross=_number(sums, "TaxInclusiveAmount"),
            prepaid=_number(sums, "PrepaidAmount"),
            rounding=_number(sums, "PayableRoundingAmount"),
            due=_number(sums, "PayableAmount"),
        ),
        attachments=[
            name
            for n in _all(root, "AdditionalDocumentReference")
            if (file := _one(n, "Attachment>EmbeddedDocumentBinaryObject")) is not None
            and (name := file.get("filename") or _text(n, "ID"))
        ],
    )


def parse_e_invoice(xml: bytes, container: Container) -> EInvoice | None:
    """The invoice in the XML, or None when the XML is broken or something else."""
    try:
        root = fromstring(xml, forbid_dtd=True)
    except (ParseError, DefusedXmlException, ValueError, LookupError):
        return None
    if root.tag == ZUGFERD_1_ROOT:
        return _parse_cii(as_cii(root), container)
    if root.tag == _CII_ROOT:
        return _parse_cii(root, container)
    if root.tag in {_UBL_INVOICE, _UBL_CREDIT_NOTE}:
        return _parse_ubl(root, container)
    return None
