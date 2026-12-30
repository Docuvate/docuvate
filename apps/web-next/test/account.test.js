// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadEdition } from '../src/extensions.js';
import { browserName } from '../src/lib/userAgent.js';
import { endOf, lastDay } from '../src/lib/validity.js';

test('a browser gets a readable name, also where it names others', () => {
  const chrome = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
  for (const [agent, name] of [
    [`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${chrome}`, 'Chrome auf macOS'],
    [`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome} Edg/143.0.0.0`, 'Edge auf Windows'],
    [`Mozilla/5.0 (Linux; Android 16) ${chrome}`, 'Chrome auf Android'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) Version/26.1 Safari/604.1', 'Safari auf iPhone'],
    ['curl/8.5.0', 'Unbekanntes Gerät'],
    [null, 'Unbekanntes Gerät'],
  ])
    assert.equal(browserName(agent), name);
});

test('an access key ends after the chosen days, at a date, or never', () => {
  const today = '2026-12-30';
  assert.equal(lastDay({ days: '7' }, today), '2027-01-06');
  assert.equal(lastDay({ days: '' }, today), '');
  assert.equal(lastDay({ days: 'date', date: '2031-02-15' }, today), '2031-02-15');
  // Today, the past and a text that is no date cannot be chosen.
  for (const date of [today, '2020-01-01', '', null])
    assert.equal(lastDay({ days: 'date', date }, today), null);
  assert.equal(new Date(endOf('2031-02-15')).getHours(), 23);
});

test('the settings name the one edition that runs', async () => {
  const ctx = { api: async () => ({ version: '1.0', revision: 'abc' }) };
  const label = async (extension) => (await loadEdition(ctx, Promise.resolve(extension)))?.label;
  assert.equal(await label(null), 'Community Edition');
  assert.equal(await label({ versions: async () => [{ label: 'Enterprise Edition' }] }), 'Enterprise Edition');
  // An extension that does not answer must not pass as the Community Edition.
  assert.equal(await label({ versions: async () => { throw new Error('down'); } }), undefined);
});
