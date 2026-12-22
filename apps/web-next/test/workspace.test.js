// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Vite imports JSON directly; Node asks for an attribute.
registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.endsWith('.json')) return next(specifier, context);
    return { ...next(specifier, context), importAttributes: { type: 'json' } };
  },
});
const { writeField } = await import('../src/api/actions.js');
const { loadWorkspace, parseAmount } = await import('../src/api/workspace.js');
const { fmtMoney } = await import('../src/lib/format.js');

const TAG = { id: 'tag-invoice', name: 'Rechnung', isInbox: false };
const SCHEMA = {
  id: 'schema-invoice',
  name: 'Rechnung',
  activeVersion: 1,
  versions: [],
  draft: {
    labelIds: [TAG.id],
    fields: [{ key: 'total_amount', label: 'Gesamtbetrag', fieldType: 'currency', required: true }],
  },
};
const documentAt = (i, value = '119,00 EUR') => ({
  id: `doc-${i}`,
  filename: `${i}.pdf`,
  title: `Rechnung ${i}`,
  status: 'ready',
  tags: [TAG],
  createdAt: '2026-12-01T00:00:00Z',
  fields: [{ key: 'global:total_amount', value, confidence: 1, userConfirmed: true }],
  pageCount: 2,
});
const answer = (body) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

/** A server that pages like the API. */
function serve(documents) {
  const calls = [];
  globalThis.fetch = async (input) => {
    const url = new URL(String(input), 'http://localhost');
    calls.push(url.pathname);
    if (url.pathname.endsWith('/documents')) {
      const limit = Number(url.searchParams.get('limit'));
      const from = Number(url.searchParams.get('cursor') ?? 0);
      const withFields = url.searchParams.get('includeFields') === 'true';
      const items = documents
        .slice(from, from + limit)
        .map((d) => ({ ...d, fields: withFields ? d.fields : undefined }));
      const hasMore = from + limit < documents.length;
      return answer({ items, hasMore, nextCursor: hasMore ? String(from + limit) : null });
    }
    if (url.pathname.includes('/documents/')) {
      const d = documents.find((x) => url.pathname.endsWith(x.id));
      return answer({ ...d, extraction: { fields: d.fields } });
    }
    if (url.pathname.endsWith('/tags')) return answer({ items: [TAG] });
    if (url.pathname.endsWith('/extraction-schemas')) return answer({ items: [SCHEMA] });
    return answer({ items: [], hasMore: false, nextCursor: null });
  };
  return calls;
}

test('loads every document with its real state, however many there are', async () => {
  const calls = serve(Array.from({ length: 450 }, (_, i) => documentAt(i)));
  const { docs } = await loadWorkspace();
  assert.equal(docs.length, 450);
  assert.deepEqual([...new Set(docs.map((d) => d.state))], ['ready']);
  assert.equal(docs[449].pages, 2);
  assert.ok(calls.length < 12, `${calls.length} requests`);
});

test('an amount without a currency stays without one', async () => {
  serve([documentAt(0, '119,00'), documentAt(1, '119,00 CHF')]);
  const { docs } = await loadWorkspace();
  assert.deepEqual(docs[0].total, { v: 119, cur: null });
  assert.deepEqual(docs[1].total, { v: 119, cur: 'CHF' });
  assert.equal(fmtMoney(119), '119,00');
});

test('reads German amounts', () => {
  assert.equal(parseAmount('1.644 EUR'), 1644);
  assert.equal(parseAmount('1644,76 EUR'), 1644.76);
  assert.equal(parseAmount('1.644,76'), 1644.76);
  assert.equal(parseAmount('12.50'), 12.5);
});

test('saving one field keeps the others the server holds', async () => {
  let sent;
  globalThis.fetch = async (_input, init = {}) => {
    if (init.method === 'PATCH') {
      sent = JSON.parse(init.body);
      return answer({});
    }
    return answer({
      extraction: {
        fields: [
          { key: 'global:vendor', value: 'Muster GmbH', userConfirmed: true },
          { key: 'global:total_amount', value: '1', confidence: 0.4 },
        ],
      },
    });
  };
  await writeField('doc-1', 'global:total_amount', '119,00 EUR', true);
  assert.deepEqual(
    sent.extractionFields.map((f) => [f.key, f.value, f.userConfirmed]),
    [
      ['global:vendor', 'Muster GmbH', true],
      ['global:total_amount', '119,00 EUR', true],
    ]
  );
});
