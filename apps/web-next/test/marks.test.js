// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { allFields, misfit, nextEmpty, rankFields, textIn, wordAt } from '../src/editor/marks.js';

const word = (text, x0, y0 = 0.1) => ({
  blockIndex: 0,
  page: 1,
  text,
  x0,
  y0,
  x1: x0 + 0.1,
  y1: y0 + 0.02,
});
const WORDS = [word('Datum:', 0.1), word('14.10.2026', 0.21), word('Seite', 0.1, 0.5)];
const schema = {
  fields: [
    { key: 'nr', name: 'Nummer', type: 'text' },
    { key: 'day', name: 'Datum', type: 'date' },
    { key: 'sum', name: 'Betrag', type: 'currency' },
    { key: 'note', name: 'Notiz', type: 'text' },
  ],
};
const nr = { key: 'nr', label: 'Nummer', type: 'text', value: 'A 1', raw: 'A 1', st: 'extracted' };

test('a marked box reads the words it covers', () => {
  assert.equal(textIn(WORDS, { x: 0.09, y: 0.09, w: 0.25, h: 0.04 }), 'Datum: 14.10.2026');
  assert.equal(textIn(WORDS, { x: 0.6, y: 0.6, w: 0.1, h: 0.1 }), '');
});

test('a click finds the word under it and nothing between words', () => {
  assert.equal(textIn(WORDS, wordAt(WORDS, 0.25, 0.11)), '14.10.2026');
  assert.equal(wordAt(WORDS, 0.25, 0.3), null);
});

test('a click on an amount takes its currency along, from either side', () => {
  const words = [word('Summe', 0.1), word('250,80', 0.3), word('€', 0.401), word('EUR', 0.7)];
  assert.equal(textIn(words, wordAt(words, 0.35, 0.11)), '250,80 €');
  assert.equal(textIn(words, wordAt(words, 0.45, 0.11)), '250,80 €');
  assert.equal(textIn(words, wordAt(words, 0.75, 0.11)), 'EUR');
  assert.equal(textIn(words, wordAt(words, 0.15, 0.11)), 'Summe');
});

test('all fields of the schema are there, the ones without a value as optional', () => {
  const fields = allFields({ fields: [nr] }, schema);
  assert.deepEqual(
    fields.map((f) => f.key),
    ['nr', 'day', 'sum', 'note']
  );
  assert.equal(fields[0], nr);
  assert.ok(fields[1].optional && fields[1].value === null && fields[1].apiKey === 'global:day');
  assert.deepEqual(allFields({ fields: [] }, null), []);
});

test('the next field is the next one without a value, each asked once', () => {
  const absent = { key: 'sum', label: 'Betrag', type: 'currency', value: null, notPresent: true };
  const fields = allFields({ fields: [nr, absent] }, schema);
  assert.equal(nextEmpty(fields, 'day'), 'note');
  assert.equal(nextEmpty(fields, 'note'), 'day');
  assert.equal(nextEmpty(fields, 'note', ['day', 'note']), null);
});

test('a text that does not fit the type is named', () => {
  const [text, day, sum] = allFields({ fields: [] }, schema);
  assert.equal(misfit(text, 'Muster'), null);
  assert.equal(misfit(day, '14.10.2026'), null);
  assert.match(misfit(day, 'Muster'), /Datum/);
  assert.equal(misfit(sum, '1.570,80 €'), null);
  assert.match(misfit(sum, 'Muster'), /Betrag/);
  assert.match(misfit(text, ' '), /kein Text/);
});

test('likely fields come first: without a value, then of a type that fits', () => {
  const fields = allFields({ fields: [nr] }, schema);
  const keys = (text) => rankFields(fields, text).map((f) => f.key);
  assert.deepEqual(keys('14.10.2026'), ['day', 'note', 'sum', 'nr']);
  assert.deepEqual(keys('1.570,80 €'), ['sum', 'note', 'day', 'nr']);
  assert.deepEqual(keys('Muster GmbH'), ['note', 'day', 'sum', 'nr']);
});
