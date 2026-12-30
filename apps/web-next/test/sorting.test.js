// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FILE, chooseKind, keepTouched, sortPlan, sortRows } from '../src/state/sorting.js';

const docs = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, inbox: 'inbox' }));
const schemas = [{ id: 's' }];
const kind = { id: 'mietvertrag', name: 'Mietvertrag' };
const items = [
  { documentId: 'a', schemaId: 's', kind: null, sure: true },
  { documentId: 'b', schemaId: 's', kind: null, sure: false },
  { documentId: 'c', schemaId: null, kind, sure: false },
  { documentId: 'd', schemaId: null, kind: null, sure: false },
  { documentId: 'e', schemaId: 'gone', kind: null, sure: true },
  { documentId: 'not listed', schemaId: 's', kind: null, sure: true },
];

test('only sure suggestions are ticked, and unknown schemas and documents are left out', () => {
  const rows = sortRows(items, docs, schemas);
  assert.deepEqual(
    rows.map((r) => [r.id, r.choice, r.on, r.group]),
    [
      ['a', 'schema:s', true, 'sure'],
      ['b', 'schema:s', false, 'unsure'],
      ['c', 'kind:mietvertrag', false, 'unsure'],
      ['d', '', false, 'none'],
      ['e', '', false, 'none'],
    ]
  );
});

test('only ticked rows are carried out, grouped by what they become', () => {
  const [a, b, c, d, e] = sortRows(items, docs, schemas);
  assert.deepEqual(sortPlan([a, b, c, d, e], docs), {
    schemas: [{ id: 's', label: undefined, documentIds: ['a'] }],
    kinds: [],
    file: [],
  });
  const plan = sortPlan([a, { ...b, on: true }, { ...c, on: true }, chooseKind(d, FILE), e], docs);
  assert.deepEqual(plan.schemas[0].documentIds, ['a', 'b']);
  assert.deepEqual(plan.kinds, [{ id: 'mietvertrag', label: 'Mietvertrag', documentIds: ['c'] }]);
  assert.deepEqual(plan.file, [['d', 'inbox']]);
});

test('fresh suggestions leave alone what a person has decided', () => {
  const rows = sortRows(items, docs, schemas);
  const old = [chooseKind(rows[3], FILE), rows[0]];
  const next = keepTouched(
    rows.map((r) => ({ ...r, choice: 'schema:x' })),
    old
  );
  assert.deepEqual(
    next.map((r) => r.choice),
    ['schema:x', 'schema:x', 'schema:x', FILE, 'schema:x']
  );
});
