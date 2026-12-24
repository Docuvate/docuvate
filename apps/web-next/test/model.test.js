// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { automationProblem, AUTOMATION_TEMPLATES } from '@docuvate/contracts';

import { describeCondition, matching } from '../src/state/automationText.js';
import {
  amountOf,
  dates,
  docStatus,
  documentsPath,
  folderPath,
  needsLook,
  sums,
  tasks,
  within,
} from '../src/state/model.js';

const field = (key, type, value, extra = {}) => ({
  key,
  label: key,
  type,
  value,
  raw: String(value ?? ''),
  conf: 0.95,
  st: value === null ? 'missing' : 'extracted',
  ...extra,
});
const invoice = {
  id: 's1',
  name: 'Rechnung',
  active: true,
  assign: { labelIds: ['l1'] },
  fields: [
    { key: 'due', name: 'Fällig am', type: 'date', role: 'due' },
    { key: 'net', name: 'Netto', type: 'currency', role: null },
    { key: 'total', name: 'Gesamt', type: 'currency', role: 'payable' },
  ],
};
const doc = (id, fields, extra = {}) => ({
  id,
  title: 'Dokument ' + id,
  state: 'ready',
  schema: 's1',
  folder: 'all',
  labelIds: [],
  labels: [],
  inbox: null,
  fields,
  ...extra,
});
const state = (docs, extra = {}) => ({
  docs,
  schemas: [invoice],
  folders: [],
  serverTasks: [],
  ...extra,
});

test('the amount with a role wins and currencies are never added up', () => {
  const a = doc('a', [
    field('net', 'currency', 100, { cur: 'EUR' }),
    field('total', 'currency', 119, { cur: 'EUR' }),
  ]);
  const b = doc('b', [field('total', 'currency', 50, { cur: 'CHF' })]);
  const S = state([a, b]);
  assert.equal(amountOf(S, a).v, 119);
  assert.deepEqual(sums(S, [a, b]), { EUR: 119, CHF: 50 });
});

test('uncertain, missing and unreadable values become tasks, confirmed ones do not', () => {
  assert.equal(needsLook(field('x', 'text', 'a', { conf: 0.5 })), true);
  assert.equal(needsLook(field('x', 'text', 'a', { conf: 0.5, st: 'confirmed' })), false);
  assert.equal(needsLook(field('x', 'text', null)), true);
  assert.equal(needsLook(field('x', 'text', null, { notPresent: true })), false);
  assert.equal(needsLook(field('x', 'date', 'bald', { bad: true })), true);
  const S = state([
    doc('late', [field('due', 'date', '2999-05-01', { conf: 0.4 })]),
    doc('soon', [field('due', 'date', '2998-05-01', { conf: 0.4 })]),
    doc('dup', [field('due', 'date', null)], { dupOf: 'late' }),
    doc('new', [], { schema: null, inbox: 'inbox-tag' }),
    doc('filed', [], { schema: null }),
    doc('broken', [], { state: 'failed' }),
  ]);
  assert.deepEqual(
    tasks(S).map((t) => [t.kind, t.doc.id]),
    [
      ['dup', 'dup'],
      ['type', 'new'],
      ['failed', 'broken'],
      ['value', 'soon'],
      ['value', 'late'],
    ]
  );
  assert.equal(docStatus(S.docs[4], tasks(S)).text, 'Abgelegt');
});

test('dates come from fields with a role, without possible duplicates', () => {
  const S = state([
    doc('a', [field('due', 'date', '2027-01-05')]),
    doc('b', [field('due', 'date', '2026-01-05')], { dupOf: 'a' }),
  ]);
  assert.deepEqual(
    dates(S).map((x) => [x.doc.id, x.date, x.sure]),
    [['a', '2027-01-05', true]]
  );
});

test('folders of any depth', () => {
  const S = {
    folders: [
      { id: '1', name: 'Haus', parentId: null },
      { id: '2', name: 'Keller', parentId: '1' },
      { id: '3', name: 'Heizung', parentId: '2' },
    ],
  };
  assert.equal(folderPath(S, '3'), 'Haus › Keller › Heizung');
  assert.deepEqual(within(S, '1'), ['1', '2', '3']);
});

test('ready-made automations run once their parameters are set, and the preview uses the shared rules', () => {
  const refs = {
    schemas: [
      { id: 's1', name: 'Rechnung', fields: [{ key: 'due', label: 'Fällig am', type: 'date' }] },
    ],
    folders: [{ id: 'f1', name: 'Haus' }],
    labels: [],
    connectors: [{ id: 'c1', name: 'Kanzlei' }],
    agents: [],
  };
  const example = { schema: 's1', folder: 'f1', connector: 'c1' };
  for (const t of AUTOMATION_TEMPLATES) {
    const parameters = t.definition.parameters.map((p) => ({
      ...p,
      value: p.value ?? example[p.type],
    }));
    assert.equal(automationProblem({ ...t.definition, parameters }, refs), null, t.name);
  }
  const high = AUTOMATION_TEMPLATES.find((t) => t.id === 'high').definition;
  const S = state([
    doc('a', [field('total', 'currency', 900, { cur: 'EUR' })]),
    doc('b', [field('total', 'currency', 900, { cur: 'CHF' })]),
    doc('c', [field('total', 'currency', 90, { cur: 'EUR' })]),
  ]);
  assert.deepEqual(
    matching(S, high).map((d) => d.id),
    ['a']
  );
  assert.equal(
    describeCondition(high, { subject: 'f:s1:due', operator: 'soon', value: 14 }, refs),
    'Fällig am (Rechnung) liegt in höchstens 14 Tagen'
  );
});

test('Dokumente opens the view chosen last, and the list when there is none', () => {
  assert.equal(documentsPath({ documentsView: 'deadlines' }), 'deadlines');
  assert.equal(documentsPath({ documentsView: 'list' }), 'documents');
  assert.equal(documentsPath({ documentsView: null }), 'documents');
  assert.equal(documentsPath({}), 'documents');
  assert.equal(documentsPath({ documentsView: 'grid' }), 'documents');
});

test('an offered label set is one task, however many documents it fits', () => {
  const offer = {
    setId: 'personal',
    name: 'Personal',
    labels: ['Urlaub'],
    documents: [1, 2, 3].map((n) => ({ documentId: String(n), label: 'Urlaub' })),
  };
  const S = { serverTasks: [], docs: [], schemas: [], labelSetOffers: [offer] };
  const [task, ...more] = tasks(S);
  assert.deepEqual(more, []);
  assert.equal(task.kind, 'labelset');
  assert.equal(task.doc, null);
  assert.match(task.sub, /3 Dokumenten/);
});
