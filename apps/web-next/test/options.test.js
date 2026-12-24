// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import test from 'node:test';

import { groupRuns, optionRows, typeAhead } from '../src/lib/options.js';

test('entries and groups become one list, empty parts drop out', () => {
  const rows = optionRows([
    ['', 'Alle'],
    null,
    false,
    { group: 'Ordner', options: [[7, 'Haus']] },
    { group: 'Label', options: [] },
    ['+', 'Mehr …'],
  ]);
  assert.deepEqual(
    rows.map((x) => [x.value, x.name, x.group]),
    [
      ['', 'Alle', ''],
      ['7', 'Haus', 'Ordner'],
      ['+', 'Mehr …', ''],
    ]
  );
  assert.equal(rows[1].raw, 7);
  assert.deepEqual(
    groupRuns(rows).map((x) => [x.group, x.rows.length]),
    [
      ['', 1],
      ['Ordner', 1],
      ['', 1],
    ]
  );
});

test('letters lead to the entry that starts with them', () => {
  const rows = optionRows(['Miete', 'Rechnung', 'Mahnung', 'Übergabe'].map((x) => [x, x]));
  assert.equal(typeAhead(rows, 'm', 0), 2);
  assert.equal(typeAhead(rows, 'mm', 2), 0);
  assert.equal(typeAhead(rows, 'ma', 0), 2);
  assert.equal(typeAhead(rows, 'ü', 0), 3);
  assert.equal(typeAhead(rows, 'x', 1), 1);
  assert.equal(typeAhead(rows, 'r', -1), 1);
  assert.equal(typeAhead([], 'r', -1), 0);
});
