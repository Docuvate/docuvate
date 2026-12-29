// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dragBox, overlap, sameBox } from '../src/editor/geometry.js';
import { buildObjects, outline } from '../src/editor/objects.js';

const block = (text, y, extra = {}) => ({
  text,
  x: 0.1,
  y,
  width: 0.5,
  height: 0.02,
  fontSizePt: 10,
  ...extra,
});
const cell = (text, x, y) => ({ text, x, y, width: 0.4, height: 0.1 });
const table = (extra = {}) => ({
  x: 0.05,
  y: 0.4,
  width: 0.8,
  height: 0.2,
  columnCount: 2,
  rows: [[cell('a', 0.05, 0.4), cell('b', 0.45, 0.4)]],
  ...extra,
});
const ir = {
  pages: [
    {
      page: 1,
      blocks: [block('Titel', 0.05, { fontSizePt: 20 }), block('Langer Absatz im Text', 0.2)],
    },
    {
      page: 2,
      blocks: [block('Kapitel', 0.05, { fontSizePt: 20 }), block('a und noch viel mehr', 0.45)],
      tables: [table()],
    },
  ],
};
const types = (objs) => objs.map((o) => `${o.page}:${o.type}`);

test('a deleted table stays away and its text shows again', () => {
  const doc = { fields: [] };
  const objs = buildObjects(ir, doc);
  assert.deepEqual(types(objs), ['1:heading', '1:text', '2:heading', '2:table']);
  const gone = objs.filter((o) => o.type === 'table');
  assert.deepEqual(types(buildObjects(ir, doc, gone)), [
    '1:heading',
    '1:text',
    '2:heading',
    '2:text',
  ]);
  // The same place on another page, or another kind of object there, is not meant.
  assert.equal(buildObjects(ir, doc, [{ ...gone[0], page: 1 }]).length, 4);
  assert.equal(buildObjects(ir, doc, [{ ...gone[0], type: 'text' }]).length, 4);
});

test('boxes of fonts without descent move down, others and rotated text stay', () => {
  const y = (extra) =>
    buildObjects({ pages: [{ page: 1, blocks: [block('gjpq', 0.3, extra)] }] }, { fields: [] })[0]
      .y;
  assert.ok(Math.abs(y({ textOriginY: 0.32 }) - 0.3042) < 1e-9);
  assert.equal(y({ textOriginY: 0.3158 }), 0.3);
  assert.equal(y({ textOriginY: 0.32, rotationDeg: 90 }), 0.3);
});

test('a box never leaves the page', () => {
  const big = {
    pages: [{ page: 1, blocks: [], tables: [table({ x: -0.1, y: 0, width: 1.4, height: 2 })] }],
  };
  const [t] = buildObjects(big, { fields: [] });
  assert.deepEqual([t.x, t.y, t.w, t.h], [0, 0, 1, 1]);
});

test('the outline covers every page and opens only the current one', () => {
  const pages = outline(buildObjects(ir, { fields: [] }), 3, 2);
  assert.deepEqual(
    pages.map((p) => [p.page, p.items.map((o) => o.type), p.more]),
    [
      [1, ['heading'], 1],
      [2, ['heading', 'table'], 0],
      [3, [], 0],
    ]
  );
});

test('overlap counts the smaller box, sameBox both', () => {
  const a = { page: 1, x: 0, y: 0, w: 1, h: 1 };
  const b = { page: 1, x: 0, y: 0, w: 0.5, h: 0.5 };
  assert.equal(overlap(a, b), 1);
  assert.equal(sameBox(a, b), 0.25);
  assert.equal(sameBox(a, { ...a, page: 2 }), 0);
});

test('a marking moves as a whole and resizes at each corner, always on the page', () => {
  const o = { x: 0.2, y: 0.3, w: 0.2, h: 0.1 };
  const near = (a, b) =>
    ['x', 'y', 'w', 'h'].forEach((k) => assert.ok(Math.abs(a[k] - b[k]) < 1e-9, `${k}: ${a[k]}`));
  near(dragBox(o, 'move', 0.1, -0.1), { x: 0.3, y: 0.2, w: 0.2, h: 0.1 });
  near(dragBox(o, 'move', 5, -5), { x: 0.8, y: 0, w: 0.2, h: 0.1 });
  near(dragBox(o, 'se', 0.1, 0.05), { x: 0.2, y: 0.3, w: 0.3, h: 0.15 });
  near(dragBox(o, 'nw', 0.05, 0.05), { x: 0.25, y: 0.35, w: 0.15, h: 0.05 });
  near(dragBox(o, 'ne', 5, -5), { x: 0.2, y: 0, w: 0.8, h: 0.4 });
  // Pulled past the opposite corner it stays small instead of turning inside out.
  near(dragBox(o, 'sw', 5, -5), { x: 0.39, y: 0.3, w: 0.01, h: 0.006 });
});

test('a value is marked where its field is named, not at an equal amount in a table', () => {
  const page = { page: 1, blocks: [block('348,67 €', 0.3), block('Gesamtbetrag: 348,67 €', 0.6)] };
  const field = (label) => ({ fields: [{ key: 'brutto', label, raw: '348,67 €' }] });
  const marked = (label) =>
    buildObjects({ pages: [page] }, field(label)).find((o) => o.type === 'field').y;
  assert.equal(marked('Gesamtbetrag'), 0.6);
  assert.equal(marked('Brutto'), 0.3);
});
