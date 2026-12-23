// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const SRC = new URL('../src/', import.meta.url);
/** Names that only mark an element, for the tour or for a state that needs no style. */
const PLAIN = new Set(
  'ans fold-n heading list monat p-v processing qa-c suggested week woche write'.split(' ')
);

test('every class in the markup has a style', () => {
  const files = readdirSync(SRC, { recursive: true }).map(String);
  const read = (end) =>
    files.filter((f) => f.endsWith(end)).map((f) => [f, readFileSync(new URL(f, SRC), 'utf8')]);
  const styled = new Set(
    read('.css').flatMap(([, css]) => [...css.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]))
  );
  const missing = [];
  for (const [file, js] of read('.js')) {
    for (const [, plain, dynamic] of js.matchAll(/\bclass=(?:"([^"]*)"|\$\{([^}]*)\})/g)) {
      const names = plain ?? [...dynamic.matchAll(/'([^']*)'/g)].map((m) => m[1]).join(' ');
      for (const name of names.split(/\s+/))
        if (/^[a-zA-Z][\w-]*\w$/.test(name) && !styled.has(name) && !PLAIN.has(name))
          missing.push(`${file}: ${name}`);
    }
  }
  assert.deepEqual(missing, []);
});
