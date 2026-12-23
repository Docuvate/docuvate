// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cases, terms } from '../src/state/cases.js';

const contract = {
  fields: [
    { key: 'nr', type: 'text', role: 'reference' },
    { key: 'from', type: 'date' },
    { key: 'to', type: 'date', role: 'term_end' },
    { key: 'notice', type: 'date', role: 'notice_deadline' },
  ],
};
const doc = (id, date, values) => ({
  id,
  title: id,
  date,
  fields: Object.entries(values).map(([key, value]) => ({
    key,
    value,
    st: 'extracted',
    conf: 0.9,
  })),
});

test('documents with the same number are one case, those without stay apart', () => {
  const docs = [
    doc('nachtrag', '2026-05-01', { nr: 'v 20418' }),
    doc('vertrag', '2025-01-01', { nr: 'V20418' }),
    doc('ohne', '2026-01-01', { nr: null }),
    doc('auch ohne', '2026-01-02', {}),
  ];
  assert.deepEqual(
    cases(contract, docs).map((c) => c.docs.map((d) => d.id)),
    [['vertrag', 'nachtrag'], ['ohne'], ['auch ohne']]
  );
});

test('the newest amendment decides the end, and the next decision comes first', () => {
  const docs = [
    doc('alt', '2024-01-01', { nr: 'A', from: '2024-01-01', to: '2026-12-31' }),
    doc('nachtrag', '2026-06-01', { nr: 'A', to: '2028-12-31', notice: '2028-09-30' }),
    doc('schreiben', '2026-07-01', { nr: 'A' }),
    doc('bald', '2025-01-01', { nr: 'B', to: '2027-06-30', notice: '2027-03-31' }),
    doc('vorbei', '2020-01-01', { nr: 'C', to: '2021-01-01' }),
  ];
  const [first, second, last] = terms(contract, docs, '2026-12-23');
  assert.deepEqual([first.title, first.next], ['bald', '2027-03-31']);
  assert.deepEqual([second.title, second.start, second.stop], ['alt', '2024-01-01', '2028-12-31']);
  assert.equal(second.docs.length, 3);
  assert.deepEqual([last.title, last.next], ['vorbei', null]);
});
