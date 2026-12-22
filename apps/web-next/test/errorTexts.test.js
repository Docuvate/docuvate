// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const texts = JSON.parse(read('../src/i18n/de.json'));
const lookup = (key) =>
  key
    .split('.')
    .reduce((node, part) => (typeof node === 'object' ? node?.[part] : undefined), texts);

test('every error key the API throws has a German text', () => {
  const root = new URL('../../api/src/', import.meta.url);
  const keys = new Set();
  for (const file of readdirSync(root, { recursive: true })) {
    if (!file.endsWith('.ts') || file.endsWith('.spec.ts')) continue;
    const source = readFileSync(new URL(file, root), 'utf8');
    for (const m of source.matchAll(/new \w*Error\(\s*'([a-z]\w*(?:\.\w+)+)'/g)) keys.add(m[1]);
  }
  assert.ok(keys.size > 50);
  assert.deepEqual([...keys].filter((key) => typeof lookup(key) !== 'string').sort(), []);
});

test('every failure code of the analysis has a German text', () => {
  const source = read('../../api/src/modules/extraction/domain/extraction-failure.ts');
  const union = source.match(
    /EXTRACTION_FAILURE_CODES[^[]*\[([^\]]+)\]|ExtractionFailureCode =([^;]+);/
  );
  const codes = [...(union?.[1] ?? union?.[2] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]);
  assert.ok(codes.length > 5);
  for (const code of codes)
    assert.equal(typeof lookup('documents.extractionFailureCode.' + code), 'string', code);
});
