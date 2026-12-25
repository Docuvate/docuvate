// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  BUILTIN_SCHEMA_CATALOG,
  type CustomFieldType,
  type EInvoiceDto,
  type EInvoicePartyDto,
} from '@docuvate/contracts';
import { describe, expect, it } from 'vitest';

import { eInvoiceFieldValue } from './e-invoice-field-value.js';

const party = (name: string | null): EInvoicePartyDto => ({
  name,
  tradingName: null,
  street: [],
  postalCode: null,
  city: null,
  country: null,
  vatId: null,
  taxNumber: null,
  contact: null,
  phone: null,
  email: null,
});

const invoice: EInvoiceDto = {
  syntax: 'cii',
  container: 'pdf',
  guideline: null,
  profile: 'EN 16931',
  typeCode: '380',
  typeName: 'Rechnung',
  number: 'RE-1',
  issueDate: '2026-12-01',
  dueDate: null,
  deliveryDate: null,
  periodStart: null,
  periodEnd: null,
  currency: 'EUR',
  buyerReference: null,
  orderReference: null,
  contractReference: null,
  projectReference: 'P-7',
  precedingInvoices: [],
  notes: [],
  seller: party('Holzhandel Muster GmbH'),
  buyer: party('Tischlerei Beispiel'),
  payee: null,
  payment: {
    means: null,
    iban: 'DE02120300000000202051',
    bic: null,
    accountName: null,
    reference: null,
    mandateReference: null,
    terms: null,
    cashDiscounts: [{ percent: '2.50', days: 10, until: '2026-12-11', basis: null }],
  },
  lines: [],
  adjustments: [],
  taxes: [],
  totals: {
    linesNet: null,
    net: '1234567.5',
    vat: '0.00',
    gross: '-1166.00',
    prepaid: null,
    rounding: null,
    due: '1000',
  },
  attachments: [],
};

const value = (key: string, fieldType: CustomFieldType = 'text', label = key) =>
  eInvoiceFieldValue(invoice, { key, label, fieldType });

describe('eInvoiceFieldValue', () => {
  it('answers the fields of the incoming invoice schema', () => {
    const fields = BUILTIN_SCHEMA_CATALOG.find((s) => s.id === 'eingangsrechnung')?.fields ?? [];
    const answers = Object.fromEntries(
      fields.map((f) => [f.key, value(f.key, f.type === 'decimal' ? 'number' : 'text', f.label)])
    );
    expect(answers).toEqual({
      rechnungsnummer: 'RE-1',
      auftrag: 'P-7',
      rechnungsart: 'Rechnung',
      lieferant: 'Holzhandel Muster GmbH',
      rechnungsdatum: '01.12.2026',
      faelligkeit: null,
      netto: '1.234.567,50 €',
      umsatzsteuer: '0,00 €',
      brutto: '-1.166,00 €',
      skonto_bis: '11.12.2026',
      skonto_prozent: '2,5',
      iban: 'DE02120300000000202051',
    });
  });

  it('knows a field by its label when the key says nothing', () => {
    expect(value('feld_3', 'text', 'Rechnungs-Nr.')).toBe('RE-1');
    expect(value('feld_4', 'date', 'Fällig am')).toBeNull();
    expect(value('feld_5', 'currency', 'Zu zahlen')).toBe('1.000,00 €');
  });

  it('leaves unknown fields and unfitting types to recognition', () => {
    expect(value('kostenstelle')).toBeNull();
    expect(value('lieferant', 'date')).toBeNull();
  });

  it('keeps a foreign currency', () => {
    expect(
      eInvoiceFieldValue(
        { ...invoice, currency: 'CHF' },
        { key: 'zahlbetrag', label: '', fieldType: 'currency' }
      )
    ).toBe('1.000,00 CHF');
  });
});
