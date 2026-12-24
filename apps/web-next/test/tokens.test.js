// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Colours, type, spacing, radii and layers come from @docuvate/tokens (docs/design-system.md). */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const SRC = new URL('../src/', import.meta.url);
const files = readdirSync(SRC, { recursive: true }).map(String);
const read = (end) =>
  files.filter((f) => f.endsWith(end)).map((f) => [f, readFileSync(new URL(f, SRC), 'utf8')]);

const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\(/i;
/** Lengths of 1px are hairlines; a size of 0 needs no token. */
const LENGTH = /(?<![\w.-])-?(?!1px)[\d.]+(?:px|rem)\b/;
const RULES = [
  [/^(?:font|font-size|(?:row-|column-)?gap|margin|padding)(?:-[a-z]+)*$/, LENGTH],
  [/^border(?:-[a-z]+)*-radius$/, LENGTH],
  [/^font-weight$/, /\d/],
  // 1 and 2 order the parts of one component; everything above is a layer of the page.
  [/^z-index$/, /^(?:[3-9]|\d\d+)/],
];

/** Colours people choose for labels are stored data; the preview canvas draws a sheet of paper. */
const OWN_COLORS = new Set(['screens/labels.js', 'editor/textPages.js']);

test('style sheets take their values from the tokens', () => {
  const raw = [];
  for (const [file, css] of read('.css')) {
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
    for (const m of plain.matchAll(/([\w-]+)\s*:\s*([^;{}]+);/g)) {
      const [, prop, value] = m;
      if (COLOR.test(value) || RULES.some(([p, v]) => p.test(prop) && v.test(value)))
        raw.push(`${file}:${plain.slice(0, m.index).split('\n').length} ${prop}: ${value}`);
    }
  }
  assert.deepEqual(raw, []);
});

test('inline styles take their values from the tokens', () => {
  const raw = [];
  for (const [file, js] of read('.js')) {
    for (const [style] of js.matchAll(/style=\$\{\{[^}]*\}\}/g))
      if (
        COLOR.test(style) ||
        /\b(?:fontSize|fontWeight|borderRadius|gap|(?:margin|padding)\w*): '?-?(?:[2-9]|\d\d+)[\d.]*(?:px)?(?=[\s,'}])(?!\s*\*)/.test(
          style
        )
      )
        raw.push(`${file}: ${style}`);
    if (!OWN_COLORS.has(file) && /['"`]#[0-9a-f]{3,8}['"`]/i.test(js)) raw.push(`${file}: colour`);
  }
  assert.deepEqual(raw, []);
});

test('every token used exists', () => {
  const css = readFileSync(createRequire(import.meta.url).resolve('@docuvate/tokens/css'), 'utf8');
  const known = new Set([...css.matchAll(/(--dv-[\w-]+):/g)].map((m) => m[1]));
  const missing = [...read('.css'), ...read('.js')].flatMap(([file, text]) =>
    [...text.matchAll(/var\((--dv-[\w-]+)/g)]
      .filter((m) => !known.has(m[1]))
      .map((m) => `${file}: ${m[1]}`)
  );
  assert.deepEqual(missing, []);
});
