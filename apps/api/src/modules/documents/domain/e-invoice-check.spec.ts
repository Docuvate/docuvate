// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { EInvoiceDto, EInvoicePartyDto } from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

import { checkEInvoice } from './e-invoice-check.js';

const party = (name: string, vatId: string | null): EInvoicePartyDto => ({
  name,
  tradingName: null,
  street: ['Werkstraße 1'],
  postalCode: '10115',
  city: 'Berlin',
  country: 'DE',
  vatId,
  taxNumber: null,
  contact: null,
  phone: null,
  email: null,
});
const seller = party('Holzhandel Muster GmbH', 'DE123456789');
const buyer = party('Tischlerei Beispiel', null);
const line = {
  id: '1',
  name: 'Eichenbrett',
  description: null,
  itemNumber: null,
  quantity: '20.0000',
  unit: 'Stück',
  unitPrice: '49.90',
  priceQuantity: null,
  adjustment: '-98.00',
  netAmount: '900.00',
  vatRate: '19.00',
};
const tax = {
  category: 'S',
  rate: '19.00',
  basis: '800.00',
  amount: '152.00',
  exemptionReason: null,
};
const totals = {
  linesNet: '900.00',
  net: '800.00',
  vat: '152.00',
  gross: '952.00',
  prepaid: '52.00',
  rounding: null,
  due: '900.00',
};
const invoice: EInvoiceDto = {
  syntax: 'cii',
  container: 'pdf',
  guideline: 'urn:cen.eu:en16931:2017',
  profile: 'EN 16931',
  typeCode: '380',
  typeName: 'Rechnung',
  number: 'RE-1',
  issueDate: '2026-12-01',
  dueDate: null,
  deliveryDate: '2026-11-28',
  periodStart: null,
  periodEnd: null,
  currency: 'EUR',
  buyerReference: null,
  orderReference: null,
  contractReference: null,
  projectReference: null,
  precedingInvoices: [],
  notes: [],
  seller,
  buyer,
  payee: null,
  payment: {
    means: null,
    iban: 'DE02120300000000202051',
    bic: null,
    accountName: null,
    reference: null,
    mandateReference: null,
    terms: null,
    cashDiscounts: [],
  },
  lines: [line],
  adjustments: [{ charge: false, amount: '100.00', reason: 'Treuerabatt' }],
  taxes: [tax],
  totals,
  attachments: [],
};
const codes = (change: Partial<EInvoiceDto>) =>
  checkEInvoice({ ...invoice, ...change }).findings.map((f) => f.code);

describe('checkEInvoice', () => {
  it('finds nothing in a complete invoice', () => {
    expect(checkEInvoice(invoice)).toEqual({ format: 'structured', findings: [] });
  });

  it.each<[string, Partial<EInvoiceDto>, string[]]>([
    ['seller name', { seller: { ...seller, name: null } }, ['missingSellerName']],
    ['seller city', { seller: { ...seller, city: null } }, ['missingSellerAddress']],
    ['tax id', { seller: { ...seller, vatId: null } }, ['missingSellerTaxId']],
    ['postal code', { buyer: { ...buyer, postalCode: null } }, ['missingBuyerAddress']],
    ['issue date', { issueDate: null }, ['missingIssueDate']],
    ['delivery date', { deliveryDate: null }, ['missingDeliveryDate']],
    ['line name', { lines: [{ ...line, name: null }] }, ['missingLineName']],
    ['lines', { lines: [] }, ['missingLines']],
    ['taxes', { taxes: [] }, ['missingTaxes']],
    ['tax rate', { taxes: [{ ...tax, rate: null }] }, ['missingTaxRate']],
  ])('names a missing detail: %s', (_, change, expected) => {
    expect(codes(change)).toEqual(expected);
  });

  it('accepts what stands in for a detail', () => {
    expect(codes({ seller: { ...seller, vatId: null, taxNumber: '30/123/45678' } })).toEqual([]);
    expect(
      codes({ seller: { ...seller, vatId: null }, taxRepresentativeVatId: 'DE999999999' })
    ).toEqual([]);
    expect(codes({ deliveryDate: null, periodEnd: '2026-11-30' })).toEqual([]);
    expect(codes({ buyer: { ...buyer, postalCode: null, country: 'IE' } })).toEqual([]);
  });

  it('asks for the reason of an exemption and for both VAT ids within the EU', () => {
    const free = { category: 'K', rate: '0', basis: '800.00', amount: '0', exemptionReason: null };
    const sums = { ...totals, vat: '0', gross: '800.00', due: '748.00' };
    expect(codes({ taxes: [free], totals: sums })).toEqual([
      'missingVatIds',
      'missingExemptionReason',
    ]);
    expect(
      codes({
        taxes: [{ ...free, exemptionReason: 'Innergemeinschaftliche Lieferung' }],
        totals: sums,
        buyer: { ...buyer, vatId: 'ATU12345678' },
      })
    ).toEqual([]);
  });

  it.each<[string, Partial<EInvoiceDto>, string, string, string]>([
    [
      'lines',
      { totals: { ...totals, linesNet: '910.00', net: '810.00', gross: '962.00', due: '910.00' } },
      'linesNetMismatch',
      '910.00',
      '900.00',
    ],
    ['net', { adjustments: [] }, 'netMismatch', '800.00', '900.00'],
    ['tax', { taxes: [{ ...tax, amount: '150.00' }] }, 'taxMismatch', '150.00', '152.00'],
    [
      'vat',
      { totals: { ...totals, vat: '100.00', gross: '900.00', due: '848.00' } },
      'vatMismatch',
      '100.00',
      '152.00',
    ],
    ['gross', { totals: { ...totals, gross: '962.00' } }, 'grossMismatch', '962.00', '952.00'],
    ['due', { totals: { ...totals, due: '952.00' } }, 'dueMismatch', '952.00', '900.00'],
  ])('shows contradictory amounts: %s', (_, change, code, stated, expected) => {
    expect(checkEInvoice({ ...invoice, ...change }).findings).toContainEqual(
      expect.objectContaining({ code, severity: 'error', stated, expected })
    );
  });

  it('multiplies quantity and price, but forgives a rounded price', () => {
    const wrong = { ...line, quantity: '10' };
    expect(checkEInvoice({ ...invoice, lines: [wrong] }).findings).toEqual([
      {
        code: 'lineMismatch',
        severity: 'hint',
        subject: '1',
        stated: '900.00',
        expected: '401.00',
      },
    ]);
    const perKilo = { ...line, quantity: '2700', unitPrice: '0.33', adjustment: null };
    expect(codes({ lines: [perKilo] })).toEqual([]);
    const perHundred = { ...line, quantity: '900', unitPrice: '100.00', priceQuantity: '100' };
    expect(codes({ lines: [{ ...perHundred, adjustment: null }] })).toEqual([]);
  });

  it('finds a mistyped IBAN and leaves other accounts alone', () => {
    const paidTo = (iban: string) => codes({ payment: { ...invoice.payment, iban } });
    expect(paidTo('DE02120300000000202015')).toEqual(['invalidIban']);
    expect(paidTo('DE02 1203 0000 0000 2020 51')).toEqual([]);
    expect(paidTo('1234567')).toEqual([]);
  });

  it('tells which formats are no e-invoice', () => {
    const format = (profile: string, guideline: string) =>
      checkEInvoice({ ...invoice, profile, guideline, lines: [] });
    expect(format('MINIMUM', 'urn:factur-x.eu:1p0:minimum')).toEqual({
      format: 'incomplete',
      findings: [],
    });
    expect(format('BASIC WL', 'urn:factur-x.eu:1p0:basicwl').format).toBe('incomplete');
    expect(
      format('ZUGFeRD 1.0 COMFORT', 'urn:ferd:CrossIndustryDocument:invoice:1p0:comfort').format
    ).toBe('outdated');
    expect(
      format('EXTENDED', 'urn:cen.eu:en16931:2017#conformant#urn:factur-x.eu:1p0:extended').format
    ).toBe('structured');
  });
});
