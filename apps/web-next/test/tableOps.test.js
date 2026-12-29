// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cellState, tableChange } from '../src/editor/tableOps.js';

const table = {
  cols: [0.25, 0.75],
  rows: [0.5],
  roles: { 0: 'header' },
  merges: [{ r: 1, c: 0, cs: 2 }],
};
const change = (cell, op) => tableChange(table, cell, op)[1];

test('a new line halves the chosen cell, or the largest part without one', () => {
  assert.deepEqual(change({ r: 0, c: 0 }, 'addcol').cols, [0.125, 0.25, 0.75]);
  assert.deepEqual(change(null, 'addcol').cols, [0.25, 0.5, 0.75]);
  assert.deepEqual(change({ r: 1, c: 0 }, 'addrow').rows, [0.5, 0.75]);
});

test('removing a line takes the one behind the cell, in the last cell the one before', () => {
  assert.deepEqual(change({ r: 0, c: 0 }, 'delcol').cols, [0.75]);
  assert.deepEqual(change({ r: 0, c: 2 }, 'delcol').cols, [0.25]);
  assert.deepEqual(change({ r: 1, c: 0 }, 'delrow').rows, []);
});

test('cells join to the right once and can be split again', () => {
  assert.equal(cellState(table, { r: 0, c: 0 }).canMerge, true);
  assert.equal(cellState(table, { r: 0, c: 2 }).canMerge, false);
  assert.equal(cellState(table, { r: 1, c: 1 }).canMerge, false);
  assert.equal(change({ r: 0, c: 1 }, 'merge').merges.length, 2);
  assert.deepEqual(change({ r: 1, c: 0 }, 'split').merges, []);
  assert.deepEqual(cellState(table, null), {});
});

test('a row role chosen again is taken back', () => {
  assert.equal(change({ r: 0, c: 0 }, 'header').roles[0], 'data');
  assert.equal(change({ r: 1, c: 0 }, 'total').roles[1], 'total');
});
