// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  areaPlan,
  chosen,
  emptyPlan,
  extended,
  highlights,
  isNewKind,
  kinds,
  list,
  mark,
  moveDocs,
  nextPayment,
  offerText,
  onlySorts,
  ownKinds,
  ownLabels,
  proposedPlan,
  stillOpen,
  templateOptions,
  unsorted,
  withKinds,
} from '../src/state/setup.js';

const invoice = {
  fields: [
    { key: 'nummer', label: 'Nummer', type: 'text', required: true },
    { key: 'ort', label: 'Ort', type: 'text' },
    { key: 'faellig', label: 'Fällig am', type: 'date', role: 'due' },
    { key: 'summe', label: 'Summe', type: 'currency', role: 'payable' },
    { key: 'menge', label: 'Menge', type: 'decimal' },
  ],
};
const doc = (date, confidence = 0.99, more = {}) => ({
  filename: 'a.pdf',
  extraction: {
    fields: [
      { key: 'global:faellig', value: date, confidence, ...more },
      { key: 'global:summe', value: '84,20 EUR', confidence: 0.99 },
    ],
  },
});

test('two schemas never share a label', () => {
  const made = ownLabels(
    [
      { id: 'a', label: 'Rechnung' },
      { id: 'b', label: 'Rechnung' },
    ],
    (id) => 'Name ' + id
  );
  assert.deepEqual(
    made.map((s) => s.label),
    ['Rechnung', 'Name b']
  );
});

test('dates and money come first, then required fields', () => {
  assert.deepEqual(highlights(invoice), ['Fällig am', 'Summe', 'Nummer']);
});

test('the next payment is the earliest certain one that is still ahead', () => {
  const next = (...docs) => nextPayment(docs, [invoice], '2026-12-24');
  assert.equal(next(doc('2027-02-01'), doc('2027-01-15'), doc('2026-01-01')).date, '2027-01-15');
  assert.equal(next(doc('2027-01-15')).amount, '84,20 EUR');
  assert.equal(next(doc('2027-01-15', 0.6)), null);
  assert.equal(next(doc('2027-01-15', 0.6, { userConfirmed: true })).date, '2027-01-15');
  assert.equal(next(doc('bald')), null);
  assert.equal(next({ filename: 'b.pdf' }), null);
});

test('lists read like a sentence', () => {
  assert.equal(list(['a']), 'a');
  assert.equal(list(['a', 'b', 'c']), 'a, b und c');
});

const nameOf = (id) => ({ a: 'Vertrag', b: 'Police' })[id];
const set = { labels: [{ name: 'Vertrag' }, { name: 'Bank' }] };
const plan = () =>
  areaPlan({ labelSet: 'x', folders: ['F', 'G'], schemas: { a: 'Vertrag', b: 'Versicherung' } });

test('single labels and folders can be left out', () => {
  const p = plan();
  assert.deepEqual(chosen(p, set, nameOf).labels, ['Vertrag', 'Bank', 'Versicherung']);
  p.off.add('label:Bank').add('folder:G');
  assert.deepEqual(chosen(p, set, nameOf).labels, ['Vertrag', 'Versicherung']);
  assert.deepEqual(chosen(p, set, nameOf).folders, ['F']);
});

test('a label stays while a chosen schema needs it, and goes with the schema', () => {
  const p = plan();
  p.off.add('label:Vertrag');
  assert.ok(chosen(p, set, nameOf).labels.includes('Vertrag'));
  p.off.add('schema:a');
  assert.ok(!chosen(p, set, nameOf).labels.includes('Vertrag'));
});

test('kinds chosen by hand need no area, and own names become labels', () => {
  const p = withKinds(emptyPlan(), ['b'], ['Patentakte'], nameOf);
  const c = chosen(p, undefined, nameOf);
  assert.deepEqual(c.labels, ['Police', 'Patentakte']);
  assert.deepEqual(
    c.schemas.map((s) => s.id),
    ['b']
  );
  assert.deepEqual(c.folders, []);
});

test('changing the kinds keeps what else was decided', () => {
  const p = plan();
  p.off.add('schema:a').add('label:Bank');
  const next = withKinds(p, ['b', 'a'], [], nameOf);
  assert.deepEqual([...next.off], ['label:Bank']);
  assert.equal(next.schemas[0].label, 'Vertrag');
});

test('search finds templates; a name is new only when nothing has it', () => {
  const market = {
    categories: [
      { id: 'x', label: 'X' },
      { id: 'y', label: 'Y' },
    ],
    schemas: [
      { id: 'a', name: 'Vertrag', category: 'x' },
      { id: 'b', name: 'Police', description: 'Schutz', category: 'y' },
    ],
  };
  assert.deepEqual(
    kinds(market, 'schutz').map((c) => c.label),
    ['Y']
  );
  assert.equal(kinds(market, '').length, 2);
  assert.equal(isNewKind(' vertrag ', market, []), false);
  assert.equal(isNewKind('Patentakte', market, ['patentakte']), false);
  assert.equal(isNewKind('Patentakte', market, []), true);
  assert.equal(isNewKind('  ', market, []), false);
});

test('an offer names the kind, or how many there are', () => {
  const one = { id: 'mietvertrag', documentIds: ['a', 'b'] };
  assert.equal(
    offerText([one], () => 'Mietvertrag', new Set()),
    '2 Dokumente sehen nach „Mietvertrag“ aus.'
  );
  const two = { id: 'x', documentIds: ['c', 'd', 'e'] };
  assert.equal(
    offerText([one, two], String, new Set()),
    '5 Dokumente passen zu 2 neuen Dokumentarten.'
  );
  assert.equal(
    offerText([one, two], String, new Set(['x'])),
    '5 Dokumente im Posteingang können zugeordnet werden.'
  );
});

const sorted = () =>
  proposedPlan({
    labelSet: null,
    folders: [],
    schemas: [
      { id: 'a', label: 'Vertrag', documentIds: ['1', '2'] },
      { id: 'b', label: 'Police', documentIds: ['3'] },
    ],
  });
const placed = (p) => p.schemas.map((s) => [s.id, s.documentIds]);

test('a document moves to another kind, and an empty guess goes with its last document', () => {
  const p = sorted();
  p.off.add('schema:b');
  const one = moveDocs(p, ['1'], 'b', nameOf);
  assert.deepEqual(placed(one), [
    ['a', ['2']],
    ['b', ['3', '1']],
  ]);
  assert.ok(!one.off.has('schema:b'));
  assert.deepEqual(placed(moveDocs(one, ['2'], 'b', nameOf)), [['b', ['3', '1', '2']]]);
  assert.deepEqual(placed(p)[0], ['a', ['1', '2']]);
});

test('a document can go to a new kind or stay in the inbox', () => {
  const c = moveDocs(sorted(), ['3'], 'c', () => 'Angebot');
  assert.deepEqual(c.schemas.at(-1), { id: 'c', label: 'Angebot', documentIds: ['3'] });
  assert.deepEqual(placed(moveDocs(sorted(), ['3'], null, nameOf)), [['a', ['1', '2']]]);
});

test('a kind chosen by hand stays without documents', () => {
  const p = withKinds(sorted(), ['a', 'b', 'c'], [], nameOf);
  assert.deepEqual(placed(moveDocs(p, ['3'], 'a', nameOf)), [
    ['a', ['1', '2', '3']],
    ['c', []],
  ]);
});

test('more documents leave alone what has been decided', () => {
  const p = moveDocs(sorted(), ['1'], 'b', nameOf);
  p.off.add('schema:a');
  const more = {
    labelSet: 'x',
    folders: ['F'],
    schemas: [
      { id: 'a', label: 'Vertrag', documentIds: ['4'] },
      { id: 'c', label: 'Angebot', documentIds: ['5'] },
    ],
  };
  const next = extended(p, more);
  assert.deepEqual(placed(next), [
    ['a', ['2', '4']],
    ['b', ['3', '1']],
    ['c', ['5']],
  ]);
  assert.deepEqual([[...next.off], next.folders, next.labelSet], [['schema:a'], ['F'], 'x']);
  assert.notEqual(mark(next), mark(p));
  assert.equal(mark(p), mark({ ...p, off: new Set(p.off) }));
});

test('own schemas can be chosen when they have a label, templates when nobody has them', () => {
  const schema = (id, more) => ({
    id,
    name: 'N' + id,
    active: true,
    assign: { labelIds: ['l'] },
    fields: [{ key: 'k', name: 'Datum', role: 'due' }],
    ...more,
  });
  const own = ownKinds(
    [
      schema('1', { catalog: { id: 'a' } }),
      schema('2', { catalog: { id: 'a' } }),
      schema('3', { active: false }),
      schema('4', { assign: { labelIds: [] } }),
    ],
    new Map([['l', 'Label']])
  );
  assert.deepEqual(
    own.map((k) => [k.id, k.name, k.label, highlights(k)]),
    [
      ['a', 'N1', 'Label', ['Datum']],
      ['2', 'N2', 'Label', ['Datum']],
    ]
  );
  const market = {
    categories: [{ id: 'x', label: 'X' }],
    schemas: ['a', 'b'].map((id) => ({ id, name: nameOf(id), category: 'x' })),
  };
  assert.deepEqual(
    templateOptions(market, new Set(['a']), (id) => 'kind:' + id),
    [{ group: 'X', options: [['kind:b', 'Police']] }]
  );
});

test('a plan only sorts when every schema is there already', () => {
  const p = proposedPlan({ schemas: [{ id: 'a', label: 'Vertrag', documentIds: ['1'] }] });
  assert.ok(onlySorts(p, new Set(['a'])));
  assert.ok(!onlySorts(p, new Set()));
  assert.ok(!onlySorts({ ...p, folders: ['F'] }, new Set(['a'])));
  assert.ok(!onlySorts({ ...p, labels: ['L'] }, new Set(['a'])));
});

test('a declined offer ends for new kinds, but for others only for its documents', () => {
  const schemas = [
    { id: 'neu', documentIds: ['1', '2'] },
    { id: 'da', documentIds: ['3', '4'] },
  ];
  assert.deepEqual(stillOpen(schemas, new Set(['da']), ['neu', '3']), [
    { id: 'da', documentIds: ['4'] },
  ]);
  assert.deepEqual(stillOpen(schemas, new Set(['da']), ['1', '2', '3', '4']), []);
});

test('unsorted are read documents in the inbox without a label', () => {
  const d = { state: 'review', inbox: 'i', labelIds: [] };
  const docs = [
    { ...d, id: 'yes' },
    { ...d, id: 'busy', state: 'processing' },
    { ...d, id: 'failed', state: 'failed' },
    { ...d, id: 'labelled', labelIds: ['l'] },
    { ...d, id: 'filed', inbox: null },
  ];
  assert.deepEqual(
    unsorted(docs).map((x) => x.id),
    ['yes']
  );
});
