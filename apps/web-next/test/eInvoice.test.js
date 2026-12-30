// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  checkResult,
  invoiceRows,
  lineCells,
  officialResult,
  paymentRows,
  sumRows,
} from '../src/editor/eInvoice.js';

const plain = (x) => JSON.parse(JSON.stringify(x).replace(/\u00a0/g, ' '));
const invoice = {
  number: 'RE-1',
  issueDate: '2026-12-01',
  dueDate: null,
  deliveryDate: null,
  periodStart: '2026-11-01',
  periodEnd: '2026-11-30',
  currency: 'EUR',
  orderReference: null,
  contractReference: null,
  projectReference: null,
  buyerReference: null,
  precedingInvoices: [],
  payee: null,
  payment: {
    means: 'SEPA-Überweisung',
    iban: 'DE02120300000000202051',
    bic: null,
    accountName: null,
    reference: null,
    mandateReference: null,
    terms: null,
    cashDiscounts: [{ percent: '2.50', days: 10, until: '2026-12-11', basis: null }],
  },
  adjustments: [{ charge: false, amount: '20.00', reason: null }],
  taxes: [
    { rate: '19.00', basis: '900.00', amount: '171.00' },
    { rate: '7.00', basis: '80.00', amount: '5.60' },
  ],
  totals: {
    linesNet: '1000.00',
    net: '980.00',
    vat: '176.60',
    gross: '1156.60',
    prepaid: '100.00',
    rounding: '0.00',
    due: '1056.60',
  },
};

test('the sums run from the lines to the amount due', () => {
  assert.deepEqual(plain(sumRows(invoice)), [
    ['Summe der Positionen', '1.000,00 €', false],
    ['Rabatt', '-20,00 €', false],
    ['Nettobetrag', '980,00 €', false],
    ['Umsatzsteuer 19 % auf 900,00 €', '171,00 €', false],
    ['Umsatzsteuer 7 % auf 80,00 €', '5,60 €', false],
    ['Gesamtbetrag', '1.156,60 €', true],
    ['Bereits gezahlt', '100,00 €', false],
    ['Zu zahlen', '1.056,60 €', true],
  ]);
});

test('what the invoice does not state is left out', () => {
  assert.deepEqual(invoiceRows(invoice), [
    ['Rechnungsnummer', 'RE-1'],
    ['Rechnungsdatum', '01.12.2026'],
    ['Leistungszeitraum', '01.11.2026 bis 30.11.2026'],
  ]);
  const totals = { ...invoice.totals, prepaid: null, due: '1156.60' };
  const rows = sumRows({ ...invoice, adjustments: [], taxes: [], totals });
  assert.deepEqual(
    rows.map((r) => r[0]),
    ['Nettobetrag', 'Umsatzsteuer', 'Gesamtbetrag']
  );
});

test('payment terms read like the page view', () => {
  assert.deepEqual(plain(paymentRows(invoice)), [
    ['Zahlungsart', 'SEPA-Überweisung'],
    ['IBAN', 'DE02 1203 0000 0000 2020 51'],
    ['Skonto', '2,5 % bis 11.12.2026'],
  ]);
});

test('a line keeps small unit prices and its discount', () => {
  const line = {
    description: null,
    itemNumber: 'A-7',
    quantity: '1200',
    unit: 'kWh',
    unitPrice: '0.0345',
    priceQuantity: '100',
    adjustment: '-1.40',
    vatRate: '19.00',
    netAmount: '40.00',
  };
  assert.deepEqual(plain(lineCells(line, 'EUR')), {
    details: ['Artikelnummer: A-7', 'Rabatt: -1,40 €'],
    quantity: '1.200 kWh',
    unitPrice: '0,0345 € je 100',
    vatRate: '19 %',
    netAmount: '40,00 €',
  });
});

test('a currency that is no code does not break the page', () => {
  const [row] = sumRows({ ...invoice, adjustments: [], currency: 'Euro' });
  assert.deepEqual(row, ['Nettobetrag', '980,00 Euro', false]);
});

test('the check says what is wrong and what a person has to judge', () => {
  const check = {
    format: 'structured',
    findings: [
      { code: 'lineMismatch', severity: 'hint', subject: '2', stated: '80.00', expected: '67.22' },
      {
        code: 'taxMismatch',
        severity: 'error',
        subject: '19.00',
        stated: '150.00',
        expected: '152.00',
      },
      { code: 'missingIssueDate', severity: 'error', subject: null, stated: null, expected: null },
    ],
  };
  assert.deepEqual(plain(checkResult({ ...invoice, profile: 'EN 16931', check })), {
    format: null,
    errors: [
      'Umsatzsteuer 19 %: Sie müsste 152,00 € sein, angegeben sind 150,00 €.',
      'Das Rechnungsdatum fehlt.',
    ],
    hints: ['Position 2: Menge mal Einzelpreis ergibt 67,22 €, berechnet sind 80,00 €.'],
  });
  const minimum = { ...invoice, profile: 'MINIMUM', check: { format: 'incomplete', findings: [] } };
  assert.match(checkResult(minimum).format, /Profil MINIMUM gilt umsatzsteuerlich nicht/);
});

test('the official rules are summed up and listed', () => {
  const result = officialResult({
    validation: {
      status: 'invalid',
      reason: null,
      ruleSets: ['XML-Schema', 'EN 16931 1.3.17'],
      errors: 1,
      warnings: 1,
      findings: [
        { rule: 'BR-CO-15', severity: 'error', message: 'Totals differ.', location: 'Invoice' },
      ],
    },
  });
  assert.equal(result.tone, 'err');
  assert.equal(
    result.title,
    'Die Rechnung verstößt gegen 1 amtliche Prüfregel. 1 Hinweis der Prüfregeln.'
  );
  assert.equal(result.findings[0].head, 'Fehler BR-CO-15');
  assert.equal(result.more, 1);
});

test('says why the official rules did not run', () => {
  const notChecked = (reason) =>
    officialResult({
      validation: {
        status: 'notChecked',
        reason,
        ruleSets: [],
        errors: 0,
        warnings: 0,
        findings: [],
      },
    });
  assert.equal(notChecked('outdatedFormat'), null);
  assert.equal(notChecked('tooLarge').tone, 'warn');
  assert.match(officialResult({}).title, /später erneut/);
});
