// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fitsCommand, hitLabel } from '../src/lib/search.js';

test('a command is found by its name and by words people know from other programs', () => {
  assert.ok(fitsCommand('', 'Importieren', 'hochladen'));
  assert.ok(fitsCommand('port', 'Importieren', 'hochladen'));
  assert.ok(fitsCommand('hochl', 'Importieren', 'hochladen upload'));
  assert.ok(fitsCommand('konnektoren', 'Konnektoren'));
});

test('other words count from their start and from three letters on', () => {
  assert.ok(!fitsCommand('ho', 'Importieren', 'hochladen'));
  assert.ok(!fitsCommand('laden', 'Importieren', 'hochladen'));
  assert.ok(!fitsCommand('rechnung', 'Importieren', 'hochladen upload'));
});

test('values read without a schema have a German name in the search', () => {
  assert.equal(hitLabel('Date'), 'Datum');
  assert.equal(hitLabel('amount'), 'Betrag');
  assert.equal(hitLabel('Rechnungsnummer'), 'Rechnungsnummer');
});
