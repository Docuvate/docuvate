// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { openRows } from '../src/editor/review.js';

const field = (key, st, more) => ({ key, label: key, value: 'x', conf: 1, st, ...more });
const labelOf = (key) => key.toUpperCase();
const keys = (rows) => rows.map((r) => r.f.key);

test('open are unsure, unfitting and missing values, not sure or optional ones', () => {
  const fields = [
    field('sure', 'extracted'),
    field('unsure', 'extracted', { conf: 0.1 }),
    field('bad', 'extracted', { bad: true }),
    field('missing', 'missing', { value: null }),
    field('absent', 'missing', { value: null, notPresent: true }),
    field('optional', 'missing', { value: null, optional: true }),
  ];
  assert.deepEqual(keys(openRows(fields, [], labelOf)), ['unsure', 'bad', 'missing']);
});

test('a suggestion joins the row of its field and never questions a decided value', () => {
  const fields = [
    field('a', 'confirmed'),
    field('b', 'corrected'),
    field('c', 'missing', { value: null, optional: true, apiKey: 'global:cc' }),
    field('d', 'extracted', { conf: 0.1 }),
  ];
  const rows = openRows(
    fields,
    ['a', 'b', 'cc', 'd', 'other'].map((fieldKey) => ({ fieldKey })),
    labelOf
  );
  assert.deepEqual(keys(rows), ['c', 'd', 'other']);
  assert.ok(rows.every((r) => r.s));
  assert.deepEqual(rows[2].f, { key: 'other', label: 'OTHER', foreign: true });
});
