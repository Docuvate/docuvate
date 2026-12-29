// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  addMonths,
  currencyOf,
  freeName,
  matches,
  monthGrid,
  parseDate,
  parseNumber,
  readValue,
  today,
  typed,
  weekStart,
  shiftMonth,
  typedDate,
  wholeNumber,
} from '../src/lib/values.js';

test('dates are read in German, English and ISO form, impossible ones are refused', () => {
  assert.equal(parseDate('5.1.2027'), '2027-01-05');
  assert.equal(parseDate('05.01.27'), '2027-01-05');
  assert.equal(parseDate('3. März 2026'), '2026-03-03');
  assert.equal(parseDate('2026-02-28'), '2026-02-28');
  assert.equal(parseDate('December 31, 2026'), '2026-12-31');
  assert.equal(parseDate('5/1/27'), '2027-01-05');
  assert.equal(parseDate('31.02.2027'), null);
  assert.equal(parseDate('morgen'), null);
});

test('numbers follow German and English notation', () => {
  assert.equal(parseNumber('1.234,56 €'), 1234.56);
  assert.equal(parseNumber('1,234.56'), 1234.56);
  assert.equal(parseNumber('1.234'), 1234);
  assert.equal(parseNumber('84.20'), 84.2);
  assert.equal(parseNumber('-12,5'), -12.5);
  assert.equal(parseNumber('zwölf'), null);
  assert.equal(parseNumber(''), null);
});

test('an amount without a currency stays without one', () => {
  assert.equal(currencyOf('180,00 CHF'), 'CHF');
  assert.deepEqual(typed('currency', '180,00'), { v: 180, cur: null });
  assert.equal(typed('currency', 'siehe Anlage'), null);
});

test('a written-out date from a document counts as a date', () => {
  assert.equal(typed('date', 'December 31, 2026'), '2026-12-31');
  assert.equal(typed('date', 'February 30, 2026'), null);
});

test('typed values are checked against the field type', () => {
  assert.deepEqual(readValue('date', '7.1.2027'), { text: '07.01.2027' });
  assert.match(readValue('date', '32.1.2027').error, /kein gültiges Datum/);
  assert.match(readValue('currency', '20').error, /Währung/);
  assert.equal(readValue('currency', '20', 'EUR').text.replace(/\s/g, ' '), '20,00 €');
  assert.match(readValue('text', '  ').error, /Bitte einen Wert/);
});

test('calendar arithmetic', () => {
  assert.equal(addMonths('2026-12-22', 1), '2027-01-01');
  assert.equal(weekStart('2026-12-27'), '2026-12-21');
  assert.equal(today(new Date(2026, 0, 5, 23, 30)), '2026-01-05');
});

test('a free name gets the first unused number', () => {
  assert.equal(freeName('Vertrag', ['Rechnung']), 'Vertrag');
  assert.equal(freeName('Vertrag', ['vertrag', 'Vertrag 2']), 'Vertrag 3');
});

test('a date field reads eight digits, an empty entry and nothing else', () => {
  assert.equal(typedDate('31012027'), '2027-01-31');
  assert.equal(typedDate(' 1.2.2027 '), '2027-02-01');
  assert.equal(typedDate(''), '');
  assert.equal(typedDate('31022027'), null);
  assert.equal(typedDate('1.2'), null);
});

test('the calendar moves by months and always shows six weeks', () => {
  assert.equal(shiftMonth('2027-01-31', 1), '2027-02-28');
  assert.equal(shiftMonth('2028-02-29', -12), '2027-02-28');
  assert.equal(shiftMonth('2026-12-24', 1), '2027-01-24');
  const days = monthGrid('2027-02-14');
  assert.equal(days.length, 42);
  assert.equal(days[0], '2027-02-01');
  assert.equal(monthGrid('2026-12-24')[0], '2026-11-30');
});

test('a whole number counts only within its limits', () => {
  assert.equal(wholeNumber(' 10 ', 1, 99), 10);
  for (const text of ['', '0', '100', '1,5', '-3', 'zehn', null])
    assert.equal(wholeNumber(text, 1, 99), null);
});

test('a search finds an entry when all its words occur, in any order', () => {
  assert.ok(matches('', 'Rechnung'));
  assert.ok(matches('  strom RECHNUNG ', 'Rechnung', 'Strom und Gas'));
  assert.ok(!matches('strom vertrag', 'Rechnung', 'Strom und Gas'));
  assert.ok(!matches('undefined', 'Rechnung', undefined));
});
