// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { test } from 'node:test';

// Vite imports JSON without an import attribute; Node needs one.
register(
  'data:text/javascript,' +
    encodeURIComponent(`export async function load(url, ctx, next) {
      if (!url.endsWith('.json')) return next(url, ctx);
      const { readFile } = await import('node:fs/promises');
      return { format: 'module', shortCircuit: true, source: 'export default ' + (await readFile(new URL(url), 'utf8')) };
    }`)
);
const { loadRemainingDocuments, loadWorkspace, mergeDocuments } = await import(
  '../src/api/workspace.js'
);
const { writeField } = await import('../src/api/actions.js');

const FIELDS = [
  { key: 'vendor', value: 'Stadtwerke', confidence: 0.9, userConfirmed: true },
  { key: 'total_amount', value: '84,20 EUR', confidence: 0.6, userConfirmed: true },
];
const SCHEMA = {
  id: 's1',
  name: 'Rechnung',
  activeVersion: 1,
  draft: {
    labelIds: [],
    fields: [
      { key: 'vendor', label: 'Absender', fieldType: 'text', required: true },
      { key: 'total_amount', label: 'Betrag', fieldType: 'currency', required: true },
    ],
  },
};

/** Answers like the API: at most 200 documents per page, field values only when asked for. */
function serve(count) {
  const calls = [];
  const all = Array.from({ length: count }, (_, i) => ({
    id: `d${i}`,
    filename: `d${i}.pdf`,
    status: 'ready',
    tags: [],
    createdAt: '2026-12-01T00:00:00Z',
  }));
  globalThis.fetch = async (url, init) => {
    const u = new URL(url, 'http://x');
    const path = u.pathname.replace('/api/v1', '');
    calls.push({ path, method: init.method, body: init.body && JSON.parse(init.body) });
    let body = { items: [] };
    if (path === '/documents') {
      const from = Number(u.searchParams.get('cursor') ?? 0);
      const to = from + Math.min(200, Number(u.searchParams.get('limit')));
      const withFields = u.searchParams.get('includeFields') === 'true';
      body = {
        items: all.slice(from, to).map((d) => (withFields ? { ...d, fields: FIELDS } : d)),
        hasMore: to < count,
        nextCursor: to < count ? String(to) : null,
        total: from ? null : count,
      };
    } else if (path === '/extraction-schemas') body = { items: [SCHEMA] };
    else if (path.startsWith('/documents/'))
      body = { ...all[0], id: path.split('/')[2], extraction: { fields: FIELDS } };
    return new Response(JSON.stringify(body));
  };
  return calls;
}

test('every document of a large archive is loaded with its real status', async () => {
  const calls = serve(1250);
  const ws = await loadWorkspace();
  assert.equal(ws.docs.length, 200);
  assert.equal(ws.total, 1250);
  let docs = ws.docs;
  await loadRemainingDocuments(
    ws.nextCursor,
    () => ws.schemas,
    (page) => (docs = mergeDocuments(docs, page)),
    () => false
  );
  assert.equal(docs.length, 1250);
  assert.equal(new Set(docs.map((d) => d.id)).size, 1250);
  assert.deepEqual([...new Set(docs.map((d) => d.state))], ['ready']);
  assert.equal(calls.filter((c) => c.path.startsWith('/documents')).length, 7);
});

test('a document that is already in the list is not replaced by an older page', () => {
  const newer = { id: 'a', state: 'ready' };
  assert.deepEqual(mergeDocuments([newer], [{ id: 'a', state: 'review' }, { id: 'b' }]), [
    newer,
    { id: 'b' },
  ]);
});

test('correcting one field keeps the other stored values', async () => {
  const calls = serve(1);
  // The list row was loaded without field values.
  await writeField({ id: 'd0', api: {} }, 'due_date', '08.01.2027', true);
  const patch = calls.find((c) => c.method === 'PATCH');
  assert.deepEqual(
    patch.body.extractionFields.map((f) => [f.key, f.value, f.userConfirmed]),
    [
      ['vendor', 'Stadtwerke', true],
      ['total_amount', '84,20 EUR', true],
      ['due_date', '08.01.2027', true],
    ]
  );
});
