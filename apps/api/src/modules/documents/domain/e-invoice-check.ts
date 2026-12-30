// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  EInvoiceCheckDto,
  EInvoiceDto,
  EInvoiceFindingCode,
  EInvoiceFindingDto,
  EInvoiceLineDto,
  EInvoicePartyDto,
  EInvoiceTaxDto,
} from '@docuvate/contracts';

/*
 * Checks what a VAT invoice has to state (§ 14 UStG) and whether its amounts agree, along the rules
 * BR-* and BR-CO-* of EN 16931. It is not the full rule set of the norm: code lists and the place of
 * an element in the XML matter to the program that wrote the invoice, not to the one paying it.
 */

// Factur-X counts from 1.0 too ("factur-x.eu:1p0:"), but is as new as ZUGFeRD 2.
const ZUGFERD_1 = 'urn:ferd:CrossIndustryDocument:invoice:1p0';
const CENT = 0.01;
const num = (value: string | null): number => Number(value ?? 0);
const total = (values: number[]): number => values.reduce((sum, value) => sum + value, 0);
/** Two amounts agree; the slack is for binary fractions. */
const agree = (a: number, b: number, tolerance = 0): boolean =>
  Math.abs(a - b) < tolerance + 0.0051;

const finding = (
  code: EInvoiceFindingCode,
  more: Partial<Omit<EInvoiceFindingDto, 'code'>> = {}
): EInvoiceFindingDto => ({
  code,
  severity: 'error',
  subject: null,
  stated: null,
  expected: null,
  ...more,
});

function amount(
  code: EInvoiceFindingCode,
  stated: string | null,
  expected: number,
  tolerance = 0,
  more: Partial<Omit<EInvoiceFindingDto, 'code'>> = {}
): EInvoiceFindingDto[] {
  if (stated === null || agree(Number(stated), expected, tolerance)) return [];
  return [finding(code, { stated, expected: expected.toFixed(2), ...more })];
}

function formatOf(invoice: EInvoiceDto): EInvoiceCheckDto['format'] {
  if (invoice.guideline?.startsWith(ZUGFERD_1)) return 'outdated';
  return invoice.profile === 'MINIMUM' || invoice.profile === 'BASIC WL'
    ? 'incomplete'
    : 'structured';
}

/** Postal codes are common, but not everywhere. */
const hasAddress = (party: EInvoicePartyDto): boolean =>
  party.city !== null &&
  (party.postalCode !== null || (party.country !== null && party.country !== 'DE'));

/** VAT categories without tax. All but Z (zero rated) and O need a reason a person can read. */
const NEEDS_REASON = new Set(['E', 'AE', 'K', 'G']);
const OUTSIDE_VAT = 'O';
const WITHIN_THE_EU = 'K';

function missingDetails(invoice: EInvoiceDto): EInvoiceFindingDto[] {
  const { seller, buyer, taxes, lines } = invoice;
  const found: EInvoiceFindingDto[] = [];
  const need = (present: boolean, ...of: Parameters<typeof finding>) => {
    if (!present) found.push(finding(...of));
  };
  need(seller.name !== null, 'missingSellerName');
  need(hasAddress(seller), 'missingSellerAddress');
  need(
    Boolean(seller.vatId ?? seller.taxNumber ?? invoice.taxRepresentativeVatId),
    'missingSellerTaxId'
  );
  need(buyer.name !== null, 'missingBuyerName');
  need(hasAddress(buyer), 'missingBuyerAddress');
  need(
    (seller.vatId !== null && buyer.vatId !== null) ||
      !taxes.some((tax) => tax.category === WITHIN_THE_EU),
    'missingVatIds'
  );
  need(invoice.issueDate !== null, 'missingIssueDate');
  need(lines.length > 0, 'missingLines');
  lines.forEach((line, index) => {
    need(line.name !== null || line.description !== null, 'missingLineName', {
      subject: lineNumber(line, index),
    });
  });
  need(taxes.length > 0, 'missingTaxes');
  need(
    taxes.every((tax) => tax.rate !== null || tax.category === OUTSIDE_VAT),
    'missingTaxRate'
  );
  need(
    taxes.every((tax) => !NEEDS_REASON.has(tax.category ?? '') || tax.exemptionReason !== null),
    'missingExemptionReason'
  );
  // It can also stand in the lines or in a note, which only a person can tell.
  need(
    [invoice.deliveryDate, invoice.periodStart, invoice.periodEnd].some((day) => day !== null),
    'missingDeliveryDate',
    { severity: 'hint' }
  );
  return found;
}

const lineNumber = (line: EInvoiceLineDto, index: number): string => line.id ?? String(index + 1);

function lineAmounts(line: EInvoiceLineDto, index: number): EInvoiceFindingDto[] {
  if (line.quantity === null || line.unitPrice === null) return [];
  const per = num(line.priceQuantity) || 1;
  const quantity = num(line.quantity);
  const decimals = line.unitPrice.split('.')[1]?.length ?? 0;
  // A rounded unit price is off by up to half its last digit, once per unit.
  const rounding = Math.abs(quantity / per) * 0.5 * 10 ** -decimals;
  return amount(
    'lineMismatch',
    line.netAmount,
    (quantity * num(line.unitPrice)) / per + num(line.adjustment),
    CENT + rounding,
    { severity: 'hint', subject: lineNumber(line, index) }
  );
}

function taxAmount(tax: EInvoiceTaxDto, invoice: EInvoiceDto): EInvoiceFindingDto[] {
  if (tax.rate === null || tax.basis === null) return [];
  // Tax may be rounded per line and then added up; some currencies have no cents.
  const tolerance =
    invoice.currency === 'EUR' ? Math.min(CENT * Math.max(1, invoice.lines.length), 1) : 1;
  const expected = (num(tax.basis) * num(tax.rate)) / 100;
  return amount('taxMismatch', tax.amount, expected, tolerance, { subject: tax.rate });
}

function contradictoryAmounts(invoice: EInvoiceDto): EInvoiceFindingDto[] {
  const { totals, lines, taxes, adjustments } = invoice;
  const nets = lines.flatMap((line) => (line.netAmount === null ? [] : [num(line.netAmount)]));
  const bases = taxes.flatMap((tax) => (tax.basis === null ? [] : [num(tax.basis)]));
  const taxed = taxes.flatMap((tax) => (tax.amount === null ? [] : [num(tax.amount)]));
  const adjusted = total(adjustments.map((a) => num(a.amount) * (a.charge ? 1 : -1)));
  // Lines can hold their own sub-lines in these two, and others can pay a part.
  const extended = /extended|extension/i.test(invoice.guideline ?? '');
  return [
    ...lines.flatMap(lineAmounts),
    ...(extended || nets.length === 0
      ? []
      : amount('linesNetMismatch', totals.linesNet, total(nets))),
    // ZUGFeRD 1.0 programs disagree on the sign of a discount.
    ...(totals.linesNet === null || formatOf(invoice) === 'outdated'
      ? []
      : amount('netMismatch', totals.net, num(totals.linesNet) + adjusted)),
    ...(bases.length === 0 ? [] : amount('taxBasisMismatch', totals.net, total(bases))),
    ...taxes.flatMap((tax) => taxAmount(tax, invoice)),
    ...(taxed.length === 0 ? [] : amount('vatMismatch', totals.vat, total(taxed))),
    ...(totals.net === null
      ? []
      : amount('grossMismatch', totals.gross, num(totals.net) + num(totals.vat))),
    ...(extended || totals.gross === null
      ? []
      : amount(
          'dueMismatch',
          totals.due,
          num(totals.gross) - num(totals.prepaid) + num(totals.rounding)
        )),
  ];
}

/** ISO 13616: the rearranged number is 1 modulo 97. Other account numbers are left alone. */
function validIban(account: string): boolean {
  const iban = account.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return !/^[A-Z]{2}\d{2}/.test(iban);
  let rest = 0;
  for (const char of iban.slice(4) + iban.slice(0, 4))
    for (const digit of String(parseInt(char, 36))) rest = (rest * 10 + Number(digit)) % 97;
  return rest === 1;
}

export function checkEInvoice(invoice: EInvoiceDto): EInvoiceCheckDto {
  const format = formatOf(invoice);
  // These profiles leave out lines and taxes on purpose, so every one of them would look wrong.
  if (format === 'incomplete') return { format, findings: [] };
  const { iban } = invoice.payment;
  return {
    format,
    findings: [
      ...missingDetails(invoice),
      ...contradictoryAmounts(invoice),
      ...(iban === null || validIban(iban)
        ? []
        : [finding('invalidIban', { severity: 'hint', stated: iban })]),
    ],
  };
}
