// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The data of an e-invoice as label and text. The wording matches the page view the worker makes
 * (apps/worker, invoice.typ). Amounts arrive as decimal strings, dates as yyyy-mm-dd. */
import { showDate, showMoney } from '../lib/values.js';

const decimal = (value, min = 0) =>
  Number(value).toLocaleString('de-DE', { minimumFractionDigits: min, maximumFractionDigits: 6 });
const percent = (value) => `${decimal(value)} %`;
/** The currency is whatever the file says; one that is no code is shown behind the amount. */
const money = (value, currency) =>
  /^[A-Z]{3}$/.test(currency ?? '')
    ? showMoney(Number(value), currency)
    : `${decimal(value, 2)} ${currency ?? ''}`.trim();
const nonzero = (value) => value !== null && Number(value) !== 0;
const day = (iso) => iso && showDate(iso);
const filled = (rows) => rows.filter((r) => r && r[1] !== null && r[1] !== '');

export function partyLines(p) {
  return {
    name: p.name ?? '–',
    address: [
      p.tradingName,
      ...p.street,
      [p.postalCode, p.city].filter(Boolean).join(' '),
      p.country === 'DE' ? null : p.country,
    ].filter(Boolean),
    details: filled([
      ['USt-IdNr.', p.vatId],
      ['Steuernummer', p.taxNumber],
      ['Ansprechpartner', p.contact],
      ['Telefon', p.phone],
      ['E-Mail', p.email],
    ]),
  };
}

export const invoiceRows = (d) =>
  filled([
    ['Rechnungsnummer', d.number],
    ['Rechnungsdatum', day(d.issueDate)],
    ['Fällig am', day(d.dueDate)],
    ['Lieferdatum', day(d.deliveryDate)],
    ['Leistungszeitraum', [d.periodStart, d.periodEnd].filter(Boolean).map(day).join(' bis ')],
    ['Bestellnummer', d.orderReference],
    ['Vertragsnummer', d.contractReference],
    ['Projektnummer', d.projectReference],
    ['Käuferreferenz', d.buyerReference],
    ['Bezug auf Rechnung', d.precedingInvoices.join(', ')],
  ]);

export function lineCells(line, currency) {
  const { quantity, unit, unitPrice, priceQuantity, adjustment, vatRate, netAmount } = line;
  const per =
    priceQuantity !== null && Number(priceQuantity) !== 1 ? ` je ${decimal(priceQuantity)}` : '';
  return {
    details: [
      line.description,
      line.itemNumber && `Artikelnummer: ${line.itemNumber}`,
      adjustment !== null &&
        `${Number(adjustment) < 0 ? 'Rabatt' : 'Zuschlag'}: ${money(adjustment, currency)}`,
    ].filter(Boolean),
    quantity: quantity === null ? '' : [decimal(quantity), unit].filter(Boolean).join(' '),
    // A price per unit may have more decimals than an amount, for example 0,0345 € per kWh.
    unitPrice:
      unitPrice === null
        ? ''
        : `${decimal(unitPrice, 2)}${currency === 'EUR' ? ' €' : currency ? ` ${currency}` : ''}${per}`,
    vatRate: vatRate === null ? '' : percent(vatRate),
    netAmount: netAmount === null ? '' : money(netAmount, currency),
  };
}

const FINDINGS = {
  missingSellerName: 'Der Name des Rechnungsstellers fehlt.',
  missingSellerAddress: 'Die Anschrift des Rechnungsstellers ist unvollständig.',
  missingSellerTaxId:
    'Steuernummer und USt-IdNr. des Rechnungsstellers fehlen. Eine davon ist Pflicht.',
  missingBuyerName: 'Der Name des Rechnungsempfängers fehlt.',
  missingBuyerAddress: 'Die Anschrift des Rechnungsempfängers ist unvollständig.',
  missingVatIds:
    'Bei einer innergemeinschaftlichen Lieferung sind die USt-IdNr. beider Seiten Pflicht. Mindestens eine fehlt.',
  missingIssueDate: 'Das Rechnungsdatum fehlt.',
  missingLines: 'Die Rechnung hat keine Positionen.',
  missingLineName: (f) => `Position ${f.subject}: Die Bezeichnung der Ware oder Leistung fehlt.`,
  missingTaxes: 'Die Aufteilung der Umsatzsteuer nach Steuersätzen fehlt.',
  missingTaxRate: 'Der Steuersatz fehlt.',
  missingExemptionReason: 'Der Grund für die Steuerbefreiung fehlt.',
  missingDeliveryDate:
    'Lieferdatum oder Leistungszeitraum fehlen bei den Angaben zur Rechnung. Eines davon ist Pflicht, kann aber auch in den Hinweisen oder Positionen stehen.',
  lineMismatch: (f, m) =>
    `Position ${f.subject}: Menge mal Einzelpreis ergibt ${m(f.expected)}, berechnet sind ${m(f.stated)}.`,
  linesNetMismatch: (f, m) =>
    `Die Positionen ergeben zusammen ${m(f.expected)}, als Summe stehen ${m(f.stated)} da.`,
  netMismatch: (f, m) =>
    `Der Nettobetrag müsste ${m(f.expected)} sein, angegeben sind ${m(f.stated)}.`,
  taxBasisMismatch: (f, m) =>
    `Die Umsatzsteuer ist für netto ${m(f.expected)} berechnet, der Nettobetrag ist ${m(f.stated)}.`,
  taxMismatch: (f, m) =>
    `Umsatzsteuer ${percent(f.subject)}: Sie müsste ${m(f.expected)} sein, angegeben sind ${m(f.stated)}.`,
  vatMismatch: (f, m) =>
    `Die Umsatzsteuer der einzelnen Sätze ergibt ${m(f.expected)}, als Summe stehen ${m(f.stated)} da.`,
  grossMismatch: (f, m) =>
    `Netto und Umsatzsteuer ergeben ${m(f.expected)}, als Gesamtbetrag stehen ${m(f.stated)} da.`,
  dueMismatch: (f, m) => `Zu zahlen wären ${m(f.expected)}, angegeben sind ${m(f.stated)}.`,
  invalidIban: 'Die IBAN ist ungültig. Prüfen Sie sie, bevor Sie zahlen.',
};

/** What the API's check found, in words: errors first, then what only a person can judge. */
export function checkResult({ check, profile, currency }) {
  const text = (f) => {
    const say = FINDINGS[f.code];
    return typeof say === 'function' ? say(f, (value) => money(value, currency)) : (say ?? f.code);
  };
  const of = (severity) => check.findings.filter((f) => f.severity === severity).map(text);
  return {
    format:
      check.format === 'structured'
        ? null
        : check.format === 'outdated'
          ? 'ZUGFeRD 1.0 gilt umsatzsteuerlich nicht als E-Rechnung. Dafür braucht es ZUGFeRD ab Version 2.0.1 oder eine XRechnung.'
          : `Das Profil ${profile} gilt umsatzsteuerlich nicht als E-Rechnung, weil Angaben wie die Positionen fehlen. Maßgeblich ist die sichtbare Seite.`,
    errors: of('error'),
    hints: of('hint'),
  };
}

const NOT_CHECKED = {
  unsupportedProfile:
    'Für das Profil dieser Rechnung gibt es keine amtlichen Prüfregeln, die Docuvate kennt.',
  tooLarge: 'Die Rechnung ist für die Prüfung nach den amtlichen Regeln zu groß.',
  failed: 'Die Prüfung nach den amtlichen Regeln ist fehlgeschlagen.',
};

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** The official rules; null where the page already says why none apply (ZUGFeRD 1.0). */
export function officialResult({ validation }) {
  if (!validation)
    return {
      tone: null,
      title:
        'Diese Rechnung wurde gelesen, bevor Docuvate die amtlichen Regeln geprüft hat. Laden Sie die Datei erneut hoch, um sie zu prüfen.',
      findings: [],
      ruleSets: [],
    };
  const { status, reason, errors, warnings, findings, ruleSets } = validation;
  if (status === 'notChecked')
    return reason === 'outdatedFormat'
      ? null
      : { tone: 'warn', title: NOT_CHECKED[reason] ?? NOT_CHECKED.failed, findings: [], ruleSets };
  const hints = warnings ? ` ${count(warnings, 'Hinweis', 'Hinweise')} der Prüfregeln.` : '';
  return {
    tone: status === 'valid' ? 'ok' : 'err',
    title:
      (status === 'valid'
        ? 'Die Rechnung erfüllt die amtlichen Prüfregeln.'
        : `Die Rechnung verstößt gegen ${count(errors, 'amtliche Prüfregel', 'amtliche Prüfregeln')}.`) +
      hints,
    findings: findings.map((f) => ({
      head: `${f.severity === 'error' ? 'Fehler' : 'Hinweis'} ${f.rule ?? ''}`.trim(),
      message: f.message,
      location: f.location,
    })),
    more: errors + warnings - findings.length,
    ruleSets,
  };
}

/** From the lines to the amount due; the third entry marks the totals that stand out. */
export function sumRows(d) {
  const t = d.totals;
  const taxes = d.taxes.length
    ? d.taxes.map((x) => [
        'Umsatzsteuer' +
          (x.rate === null ? '' : ` ${percent(x.rate)}`) +
          (d.taxes.length > 1 && x.basis !== null ? ` auf ${money(x.basis, d.currency)}` : ''),
        x.amount,
      ])
    : [['Umsatzsteuer', t.vat]];
  return filled([
    d.adjustments.length > 0 && ['Summe der Positionen', t.linesNet],
    ...d.adjustments.map((a) => [
      a.reason ?? (a.charge ? 'Zuschlag' : 'Rabatt'),
      a.charge ? a.amount : String(-Number(a.amount)),
    ]),
    ['Nettobetrag', t.net],
    ...taxes,
    ['Gesamtbetrag', t.gross, true],
    nonzero(t.prepaid) && ['Bereits gezahlt', t.prepaid],
    nonzero(t.rounding) && ['Rundung', t.rounding],
    t.due !== t.gross && ['Zu zahlen', t.due, true],
  ]).map(([label, value, strong]) => [label, money(value, d.currency), !!strong]);
}

export function paymentRows(d) {
  const p = d.payment;
  return filled([
    ['Zahlungsart', p.means],
    ['Zahlungsempfänger', d.payee],
    ['Kontoinhaber', p.accountName],
    ['IBAN', p.iban && p.iban.replace(/(.{4})(?=.)/g, '$1 ')],
    ['BIC', p.bic],
    ['Verwendungszweck', p.reference],
    ['Mandatsreferenz', p.mandateReference],
    ...p.cashDiscounts.map((c) => [
      'Skonto',
      percent(c.percent) +
        (c.until ? ` bis ${day(c.until)}` : ` innerhalb von ${c.days} Tagen`) +
        (c.basis === null ? '' : ` auf ${money(c.basis, d.currency)}`),
    ]),
    ['Zahlungsbedingungen', p.terms],
  ]);
}
