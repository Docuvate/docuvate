// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { CustomFieldType, EInvoiceDto } from '@docuvate/contracts';

import { valueFitsFieldType } from '../../search/domain/normalize-field-value.js';

function groupedNumber(decimal: string, minDecimals: number): string {
  const [whole = '0', fraction = ''] = decimal.replace(/^[-+]/, '').split('.');
  const decimals = fraction.replace(/0+$/, '').padEnd(minDecimals, '0');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, '.');
  return (decimal.startsWith('-') ? '-' : '') + grouped + (decimals ? `,${decimals}` : '');
}

/** The spelling a person would enter, so filters and corrections treat the value like any other. */
const money = (amount: string | null, invoice: EInvoiceDto): string | null => {
  if (amount === null) return null;
  const currency = invoice.currency === 'EUR' ? '€' : (invoice.currency ?? '');
  return `${groupedNumber(amount, 2)} ${currency}`.trim();
};
const day = (iso: string | null | undefined): string | null =>
  iso ? iso.split('-').reverse().join('.') : null;

type Term = (invoice: EInvoiceDto) => string | null;

/** What a schema field asks for, by the usual names of such fields. */
const TERMS: [names: string[], read: Term][] = [
  [['rechnungsnummer', 'rechnungsnr', 'belegnummer', 'invoicenumber'], (i) => i.number],
  [['rechnungsart', 'belegart', 'invoicetype'], (i) => i.typeName],
  [
    ['rechnungsdatum', 'belegdatum', 'ausstellungsdatum', 'datum', 'invoicedate', 'date'],
    (i) => day(i.issueDate),
  ],
  [
    ['faelligkeit', 'faelligkeitsdatum', 'faelligam', 'zahlbarbis', 'zahlungsziel', 'duedate'],
    (i) => day(i.dueDate),
  ],
  [['lieferdatum', 'leistungsdatum', 'deliverydate'], (i) => day(i.deliveryDate)],
  [
    ['lieferant', 'absender', 'rechnungssteller', 'verkaeufer', 'vendor', 'supplier', 'seller'],
    (i) => i.seller.name,
  ],
  [['kunde', 'rechnungsempfaenger', 'kaeufer', 'customer', 'buyer'], (i) => i.buyer.name],
  [
    ['auftrag', 'auftragsnummer', 'auftragoderprojekt'],
    (i) => i.orderReference ?? i.projectReference ?? i.contractReference,
  ],
  [['bestellnummer', 'ordernumber'], (i) => i.orderReference],
  [['projekt', 'projektnummer'], (i) => i.projectReference],
  [['vertragsnummer'], (i) => i.contractReference],
  [['leitwegid', 'kaeuferreferenz', 'buyerreference'], (i) => i.buyerReference],
  [['netto', 'nettobetrag', 'nettosumme', 'netamount'], (i) => money(i.totals.net, i)],
  [
    ['umsatzsteuer', 'umsatzsteuerbetrag', 'mehrwertsteuer', 'mwst', 'ust', 'steuerbetrag', 'vat'],
    (i) => money(i.totals.vat, i),
  ],
  [
    [
      'brutto',
      'bruttobetrag',
      'gesamtbetrag',
      'rechnungsbetrag',
      'betrag',
      'summe',
      'amount',
      'total',
    ],
    (i) => money(i.totals.gross, i),
  ],
  [['zahlbetrag', 'offenerbetrag', 'zuzahlen', 'amountdue'], (i) => money(i.totals.due, i)],
  [['skontobis'], (i) => day(i.payment.cashDiscounts.at(0)?.until)],
  [
    ['skontoprozent', 'skontoinprozent', 'skontosatz'],
    (i) => {
      const percent = i.payment.cashDiscounts.at(0)?.percent;
      return percent === undefined ? null : groupedNumber(percent, 0);
    },
  ],
  [['iban', 'ibandeslieferanten'], (i) => i.payment.iban],
  [['bic'], (i) => i.payment.bic],
  [['verwendungszweck', 'zahlungsreferenz'], (i) => i.payment.reference],
  [['waehrung', 'currency'], (i) => i.currency],
  [['ustidnr', 'ustid', 'umsatzsteuerid', 'vatid'], (i) => i.seller.vatId],
  [['steuernummer'], (i) => i.seller.taxNumber],
];
const TERM_BY_NAME = new Map(TERMS.flatMap(([names, read]) => names.map((name) => [name, read])));

const nameOf = (text: string): string =>
  text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]/g, '');

/** The value an e-invoice states for a schema field; null when it has none for it. */
export function eInvoiceFieldValue(
  invoice: EInvoiceDto,
  field: { key: string; label: string; fieldType: CustomFieldType }
): string | null {
  const read = TERM_BY_NAME.get(nameOf(field.key)) ?? TERM_BY_NAME.get(nameOf(field.label));
  const value = read?.(invoice)?.trim();
  return value && valueFitsFieldType(value, field.fieldType) ? value : null;
}
