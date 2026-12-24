// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/** How an alternate theme is built from its JSON file. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { colorRoles, loadStaticTokens, readColorJson, resolveTheme } from './lib.mjs';

const roles = colorRoles(readColorJson());
const tokens = loadStaticTokens();
const theme = (source, id = 'sample') =>
  resolveTheme(id, { label: 'Sample', scheme: 'dark', ...source }, roles, tokens);

test('a theme has every colour: its own ones and the rest of its scheme', () => {
  const { colors } = theme({ color: { accent: '#123456' } });
  assert.equal(colors.accent, '#123456');
  assert.equal(colors.bg, roles.find((r) => r.role === 'bg').dark);
  assert.equal(Object.keys(colors).length, roles.length);
});

test('aliases of a changed token are repeated, all others are not', () => {
  const changed = theme({ tokens: { 'radius.md': '{radius.xs}' } }).tokens;
  const byId = Object.fromEntries(changed.map((t) => [t.id, t]));
  assert.deepEqual(Object.keys(byId).sort(), ['radius.chip', 'radius.control', 'radius.md']);
  assert.equal(byId['radius.control'].cssValue, 'var(--dv-radius-md)');
  assert.equal(byId['radius.control'].resolved, '0.125rem');
});

test('a theme cannot invent roles or tokens, or replace light and dark', () => {
  assert.throws(() => theme({ color: { acent: '#123456' } }), /unknown colour role acent/);
  assert.throws(() => theme({ tokens: { 'radius.xxl': '1rem' } }), /unknown token radius\.xxl/);
  assert.throws(() => theme({ tokens: { 'radius.md': '{radius.no}' } }), /unknown token alias/);
  assert.throws(() => theme({ tokens: { 'radius.md': '{radius.control}' } }), /circular/);
  assert.throws(() => theme({ scheme: 'blue' }), /scheme must be/);
  assert.throws(() => theme({}, 'dark'), /light and dark live in/);
});
