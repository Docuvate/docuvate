// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cases, eventDate, projects, terms, withPayment } from '../src/state/cases.js';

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

test('one order runs across kinds of documents, and only invoices are added up', () => {
  const ref = { key: 'auftrag', type: 'text', role: 'reference' };
  const schemas = [
    {
      id: 'offer',
      name: 'Angebot',
      fields: [ref, { key: 'datum', type: 'date' }, { key: 'summe', type: 'currency' }],
    },
    {
      id: 'defect',
      name: 'Mängelanzeige',
      fields: [
        ref,
        { key: 'datum', type: 'date' },
        { key: 'frist', name: 'Frist zur Beseitigung', type: 'date', role: 'deadline' },
      ],
    },
    {
      id: 'invoice',
      name: 'Rechnung',
      fields: [ref, { key: 'summe', type: 'currency', role: 'payable' }],
    },
    { id: 'contract', name: 'Vertrag', fields: [{ ...ref, key: 'vertragsnummer' }] },
  ];
  const of = (schema, d) => ({ ...d, schema });
  const docs = [
    of('invoice', doc('rechnung', '2026-12-01', { auftrag: 'au 7', summe: 100 })),
    of('offer', doc('angebot', '2026-12-05', { auftrag: 'AU7', datum: '2026-03-01', summe: 900 })),
    of(
      'defect',
      doc('mangel', '2026-12-10', { auftrag: 'AU 7', datum: '2026-12-10', frist: '2027-01-15' })
    ),
    // Two invoices of one order are grouped in their own lane; a contract with the same number is another thing.
    of('invoice', doc('r1', '2026-10-01', { auftrag: 'AU8' })),
    of('invoice', doc('r2', '2026-11-01', { auftrag: 'AU8' })),
    of('contract', doc('vertrag', '2026-11-01', { vertragsnummer: 'AU8' })),
  ];
  const found = projects(schemas, docs, '2026-12-23');
  assert.equal(found.length, 1);
  const [p] = found;
  assert.deepEqual(
    p.docs.map((d) => d.id),
    ['angebot', 'rechnung', 'mangel']
  );
  assert.deepEqual(
    [p.start, p.stop, p.notice, p.noticeName, p.noticeDoc.id],
    ['2026-03-01', '2027-01-15', '2027-01-15', 'Frist zur Beseitigung', 'mangel']
  );
  assert.deepEqual(
    withPayment(schemas, p.docs).map((d) => d.id),
    ['rechnung']
  );
});

test('an invoice counts when it is due, else when it was issued, not when it was uploaded', () => {
  const issued = { key: 'datum', type: 'date' };
  const invoice = {
    fields: [
      issued,
      { key: 'faellig', type: 'date', role: 'due' },
      { key: 'summe', type: 'currency', role: 'payable' },
    ],
  };
  const on = (schema, values) => eventDate(schema, doc('d', '2026-12-25', values));
  assert.equal(on(invoice, { datum: '2026-10-02', faellig: '2026-11-01' }).date, '2026-11-01');
  assert.equal(on(invoice, { datum: '2026-10-02', faellig: null }).date, '2026-10-02');
  assert.equal(on(invoice, {}).date, '2026-12-25');
  // A date without a role can mean anything where no money is asked for, such as "employed since".
  assert.equal(on({ fields: [issued] }, { datum: '2019-01-01' }).date, '2026-12-25');

  const doubtful = doc('d', '2026-12-25', { datum: '2026-10-02' });
  doubtful.fields[0].conf = 0.1;
  assert.deepEqual(eventDate(invoice, doubtful), { date: '2026-10-02', unsure: true });
});
