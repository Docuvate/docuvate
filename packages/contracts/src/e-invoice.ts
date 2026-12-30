// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/*
 * Structured data of an e-invoice (EN 16931), read from the XML of a ZUGFeRD or Factur-X PDF or of
 * an XRechnung. Amounts, rates and quantities are decimal strings, dates are yyyy-mm-dd.
 */

export interface EInvoicePartyDto {
  name: string | null;
  tradingName: string | null;
  street: string[];
  postalCode: string | null;
  city: string | null;
  country: string | null;
  vatId: string | null;
  taxNumber: string | null;
  contact: string | null;
  phone: string | null;
  email: string | null;
}

export interface EInvoiceLineDto {
  id: string | null;
  name: string | null;
  description: string | null;
  itemNumber: string | null;
  quantity: string | null;
  unit: string | null;
  unitPrice: string | null;
  /** The quantity the unit price is for, when it is not one. */
  priceQuantity: string | null;
  /** Discounts (negative) and surcharges of the line, already part of the net amount. */
  adjustment: string | null;
  netAmount: string | null;
  vatRate: string | null;
}

/** Discount or surcharge on the whole invoice. */
export interface EInvoiceAdjustmentDto {
  charge: boolean;
  amount: string;
  reason: string | null;
}

export interface EInvoiceTaxDto {
  category: string | null;
  rate: string | null;
  basis: string | null;
  amount: string | null;
  exemptionReason: string | null;
}

export interface EInvoiceTotalsDto {
  linesNet: string | null;
  net: string | null;
  vat: string | null;
  gross: string | null;
  prepaid: string | null;
  rounding: string | null;
  due: string | null;
}

export interface EInvoiceCashDiscountDto {
  percent: string;
  days: number;
  /** Last day, counted from the invoice date. */
  until: string | null;
  basis: string | null;
}

export interface EInvoicePaymentDto {
  means: string | null;
  iban: string | null;
  bic: string | null;
  accountName: string | null;
  reference: string | null;
  mandateReference: string | null;
  terms: string | null;
  cashDiscounts: EInvoiceCashDiscountDto[];
}

export interface EInvoiceRuleFindingDto {
  /** Id of the rule, such as `BR-CO-15`; `XSD` for the XML schema. */
  rule: string | null;
  severity: 'error' | 'warning';
  /** In the words of the publisher of the rule, mostly English. */
  message: string;
  location: string | null;
}

export const E_INVOICE_NOT_CHECKED_REASONS = [
  'outdatedFormat',
  'unsupportedProfile',
  'tooLarge',
  'failed',
] as const;
export type EInvoiceNotCheckedReason = (typeof E_INVOICE_NOT_CHECKED_REASONS)[number];

/** Result of the official XML schema and Schematron rules of the invoice's guideline. */
export interface EInvoiceValidationDto {
  status: 'valid' | 'invalid' | 'notChecked';
  reason: EInvoiceNotCheckedReason | null;
  /** The applied rule sets with their versions. */
  ruleSets: string[];
  errors: number;
  warnings: number;
  /** The first findings only; the counts are complete. */
  findings: EInvoiceRuleFindingDto[];
}

export interface EInvoiceDto {
  syntax: 'cii' | 'ubl';
  /** `pdf`: the XML is embedded in a PDF; `xml`: the file itself is the invoice. */
  container: 'pdf' | 'xml';
  guideline: string | null;
  profile: string | null;
  typeCode: string | null;
  typeName: string | null;
  number: string;
  issueDate: string | null;
  dueDate: string | null;
  deliveryDate: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  currency: string | null;
  buyerReference: string | null;
  orderReference: string | null;
  contractReference: string | null;
  projectReference: string | null;
  precedingInvoices: string[];
  notes: string[];
  seller: EInvoicePartyDto;
  buyer: EInvoicePartyDto;
  /** VAT id of the representative of a foreign seller; invoices read earlier do not have it. */
  taxRepresentativeVatId?: string | null;
  payee: string | null;
  payment: EInvoicePaymentDto;
  lines: EInvoiceLineDto[];
  adjustments: EInvoiceAdjustmentDto[];
  taxes: EInvoiceTaxDto[];
  totals: EInvoiceTotalsDto;
  /** Names of files embedded in the XML. */
  attachments: string[];
  /** Missing on invoices read before the official rules were applied. */
  validation?: EInvoiceValidationDto | null;
}

/**
 * What the check of an e-invoice can find. The codes named `missing…` are details a VAT invoice has to
 * state; those ending in `Mismatch` are amounts that contradict each other.
 */
export const E_INVOICE_FINDING_CODES = [
  'missingSellerName',
  'missingSellerAddress',
  'missingSellerTaxId',
  'missingBuyerName',
  'missingBuyerAddress',
  'missingVatIds',
  'missingIssueDate',
  'missingLines',
  'missingLineName',
  'missingTaxes',
  'missingTaxRate',
  'missingExemptionReason',
  'missingDeliveryDate',
  'lineMismatch',
  'linesNetMismatch',
  'netMismatch',
  'taxBasisMismatch',
  'taxMismatch',
  'vatMismatch',
  'grossMismatch',
  'dueMismatch',
  'invalidIban',
] as const;
export type EInvoiceFindingCode = (typeof E_INVOICE_FINDING_CODES)[number];

export interface EInvoiceFindingDto {
  code: EInvoiceFindingCode;
  /** `error`: missing or contradictory; `hint`: worth a look, but it can be right. */
  severity: 'error' | 'hint';
  /** Number of the line, or VAT rate, the finding is about. */
  subject: string | null;
  /** For amounts: what the invoice states, and what its other amounts add up to. */
  stated: string | null;
  expected: string | null;
}

export interface EInvoiceCheckDto {
  /**
   * `structured`: has the data of a full invoice; `incomplete`: MINIMUM and BASIC WL have no lines;
   * `outdated`: ZUGFeRD 1.0. The latter two are no e-invoices under German VAT law.
   */
  format: 'structured' | 'incomplete' | 'outdated';
  findings: EInvoiceFindingDto[];
}

/** The answer of GET /documents/:id/e-invoice. */
export interface CheckedEInvoiceDto extends EInvoiceDto {
  check: EInvoiceCheckDto;
}
