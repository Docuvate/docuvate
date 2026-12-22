// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { decodeText, GRID, paginateText } from '../src/editor/textPages.js';

const fixture = JSON.parse(
  readFileSync(new URL('../../worker/tests/fixtures/text_pages.json', import.meta.url), 'utf8')
);

test('the grid matches the worker', () => {
  assert.deepEqual({ ...GRID, ratio: undefined }, { ...fixture.grid, ratio: undefined });
});

for (const c of fixture.cases)
  test(c.name, () => assert.deepEqual(paginateText(c.text.repeat(c.repeat ?? 1)), c.pages));

test('reads UTF-8, UTF-16 and Windows-1252', () => {
  assert.equal(decodeText(new TextEncoder().encode('Größe')), 'Größe');
  assert.equal(decodeText(new Uint8Array([0xff, 0xfe, 0xdf, 0])), 'ß');
  assert.equal(decodeText(new Uint8Array([0x47, 0x72, 0xf6, 0xdf, 0x65])), 'Größe');
});
