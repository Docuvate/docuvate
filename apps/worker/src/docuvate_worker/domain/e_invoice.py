# SPDX-FileCopyrightText: 2026 Thomas Faust
# SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

"""Structured data of an electronic invoice (EN 16931): what its XML says, not what a page shows.

Amounts, rates and quantities are decimal strings and dates are ISO strings, exactly as stated.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class _Model(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, frozen=True)


class EInvoiceParty(_Model):
    name: str | None = None
    trading_name: str | None = None
    street: list[str] = Field(default_factory=list)
    postal_code: str | None = None
    city: str | None = None
    country: str | None = None
    vat_id: str | None = None
    tax_number: str | None = None
    contact: str | None = None
    phone: str | None = None
    email: str | None = None


class EInvoiceLine(_Model):
    id: str | None = None
    name: str | None = None
    description: str | None = None
    item_number: str | None = None
    quantity: str | None = None
    unit: str | None = None
    unit_price: str | None = None
    # The quantity the unit price is for, when it is not one.
    price_quantity: str | None = None
    # Discounts (negative) and surcharges of the line, already part of the net amount.
    adjustment: str | None = None
    net_amount: str | None = None
    vat_rate: str | None = None


class EInvoiceAdjustment(_Model):
    """Discount or surcharge on the whole invoice."""

    charge: bool
    amount: str
    reason: str | None = None


class EInvoiceTax(_Model):
    category: str | None = None
    rate: str | None = None
    basis: str | None = None
    amount: str | None = None
    exemption_reason: str | None = None


class EInvoiceTotals(_Model):
    lines_net: str | None = None
    net: str | None = None
    vat: str | None = None
    gross: str | None = None
    prepaid: str | None = None
    rounding: str | None = None
    due: str | None = None


class EInvoiceCashDiscount(_Model):
    percent: str
    days: int
    # Last day, counted from the invoice date.
    until: str | None = None
    basis: str | None = None


class EInvoicePayment(_Model):
    means: str | None = None
    iban: str | None = None
    bic: str | None = None
    account_name: str | None = None
    reference: str | None = None
    mandate_reference: str | None = None
    terms: str | None = None
    cash_discounts: list[EInvoiceCashDiscount] = Field(default_factory=list)


class EInvoiceRuleFinding(_Model):
    """One broken rule, in the words of whoever publishes the rule."""

    rule: str | None = None
    severity: Literal["error", "warning"]
    message: str
    location: str | None = None


class EInvoiceValidation(_Model):
    """Result of the official schema and Schematron rules."""

    status: Literal["valid", "invalid", "notChecked"]
    # Why nothing was checked.
    reason: Literal["outdatedFormat", "unsupportedProfile", "tooLarge", "failed"] | None = None
    # The rule sets that were applied, with their versions.
    rule_sets: list[str] = Field(default_factory=list)
    errors: int = 0
    warnings: int = 0
    # The first findings only; the counts are complete.
    findings: list[EInvoiceRuleFinding] = Field(default_factory=list)


class EInvoice(_Model):
    syntax: Literal["cii", "ubl"]
    # "pdf": the XML is embedded in a PDF (ZUGFeRD, Factur-X); "xml": the file is the invoice.
    container: Literal["pdf", "xml"]
    guideline: str | None = None
    profile: str | None = None
    type_code: str | None = None
    type_name: str | None = None
    number: str
    issue_date: str | None = None
    due_date: str | None = None
    delivery_date: str | None = None
    period_start: str | None = None
    period_end: str | None = None
    currency: str | None = None
    buyer_reference: str | None = None
    order_reference: str | None = None
    contract_reference: str | None = None
    project_reference: str | None = None
    preceding_invoices: list[str] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)
    seller: EInvoiceParty = Field(default_factory=EInvoiceParty)
    buyer: EInvoiceParty = Field(default_factory=EInvoiceParty)
    # A foreign seller can owe the tax through a representative, whose VAT id then counts.
    tax_representative_vat_id: str | None = None
    payee: str | None = None
    payment: EInvoicePayment = Field(default_factory=EInvoicePayment)
    lines: list[EInvoiceLine] = Field(default_factory=list)
    adjustments: list[EInvoiceAdjustment] = Field(default_factory=list)
    taxes: list[EInvoiceTax] = Field(default_factory=list)
    totals: EInvoiceTotals = Field(default_factory=EInvoiceTotals)
    attachments: list[str] = Field(default_factory=list)
    # None for invoices read before the official rules were applied.
    validation: EInvoiceValidation | None = None
