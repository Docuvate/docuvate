// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Shared token helpers for build.mjs and governance tests.
 * Single source of truth: JSON under ./tokens. Everything in dist/ is generated from it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const tokensDir = path.join(here, 'tokens');
export const themesDir = path.join(here, 'themes');
export const PREFIX = 'dv';
export const THEME_ATTR = 'data-docuvate-theme';

/** Static (theme-independent) token files, in output order. Colours live only in color.json. */
export const STATIC_FILES = [
  'typography.json',
  'type.json',
  'space.json',
  'radius.json',
  'border.json',
  'shadow.json',
  'motion.json',
  'layer.json',
  'state.json',
];

const ALIAS = /^\{([a-z0-9.-]+)\}$/i;

export function readTokenJson(name) {
  return JSON.parse(fs.readFileSync(path.join(tokensDir, name), 'utf8'));
}

export function readColorJson() {
  return readTokenJson('color.json');
}

function flatten(obj, file, prefixParts = []) {
  const out = [];
  for (const [key, val] of Object.entries(obj)) {
    const parts = [...prefixParts, key];
    if (val && typeof val === 'object' && 'value' in val) {
      out.push({
        path: parts,
        value: String(val.value),
        comment: typeof val.comment === 'string' ? val.comment : '',
        file,
      });
    } else if (val && typeof val === 'object') {
      out.push(...flatten(val, file, parts));
    }
  }
  return out;
}

export function cssVarName(pathParts) {
  return `--${PREFIX}-${pathParts.join('-')}`;
}

export function camelName(pathParts) {
  const flat = pathParts.join('-').split('-').filter(Boolean);
  return flat.map((p, i) => (i === 0 ? p : p.charAt(0).toUpperCase() + p.slice(1))).join('');
}

export function aliasTarget(value) {
  const match = ALIAS.exec(value);
  return match ? match[1] : null;
}

/** Flattened static tokens with alias metadata and fully resolved literal values. */
export function loadStaticTokens() {
  const flat = STATIC_FILES.flatMap((file) => flatten(readTokenJson(file), file));
  const byPath = new Map(flat.map((t) => [t.path.join('.'), t]));
  function resolve(token, seen = new Set()) {
    const target = aliasTarget(token.value);
    if (!target) return token.value;
    if (seen.has(target)) throw new Error(`Circular token alias at ${target}`);
    const next = byPath.get(target);
    if (!next) throw new Error(`Unknown token alias {${target}} in ${token.path.join('.')}`);
    seen.add(target);
    return resolve(next, seen);
  }
  return flat.map((token) => {
    const target = aliasTarget(token.value);
    return {
      ...token,
      id: token.path.join('.'),
      cssVar: cssVarName(token.path),
      camel: camelName(token.path),
      aliasOf: target,
      cssValue: target ? `var(${cssVarName(target.split('.'))})` : token.value,
      resolved: resolve(token),
    };
  });
}

export function colorRoles(colorJson) {
  const light = colorJson.color.light;
  const dark = colorJson.color.dark;
  return Object.keys(light).map((role) => ({
    role,
    cssVar: cssVarName(['color', role]),
    light: light[role].value,
    dark: dark[role]?.value ?? null,
  }));
}

/** Colour schemes a theme can build on; also the two themes the app offers. */
const SCHEMES = ['light', 'dark'];

/**
 * One alternate theme: the palette of its scheme plus the values it changes. It can only change
 * what exists, so every component works in every theme.
 */
export function resolveTheme(id, source, roles, tokens) {
  const wrong = (what) => new Error(`Theme "${id}": ${what}`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw wrong('the file name must be kebab-case');
  if (SCHEMES.includes(id)) throw wrong('light and dark live in tokens/color.json');
  if (!source.label) throw wrong('label is missing');
  if (!SCHEMES.includes(source.scheme)) throw wrong('scheme must be light or dark');

  const color = source.color ?? {};
  for (const role of Object.keys(color)) {
    if (!roles.some((r) => r.role === role)) throw wrong(`unknown colour role ${role}`);
  }
  const byId = new Map(tokens.map((t) => [t.id, t]));
  const changed = source.tokens ?? {};
  for (const [token, value] of Object.entries(changed)) {
    if (!byId.has(token)) throw wrong(`unknown token ${token}`);
    const target = aliasTarget(value);
    if (target && !byId.has(target)) throw wrong(`unknown token alias {${target}} in ${token}`);
  }

  const valueOf = (token) => changed[token] ?? byId.get(token).value;
  const chain = (token, seen = []) => {
    if (seen.includes(token)) throw wrong(`circular token alias at ${token}`);
    const target = aliasTarget(valueOf(token));
    return target ? chain(target, [...seen, token]) : [...seen, token];
  };
  return {
    id,
    label: source.label,
    scheme: source.scheme,
    colors: Object.fromEntries(roles.map((r) => [r.role, color[r.role] ?? r[source.scheme]])),
    // Aliases of a changed token are repeated: a variable resolves where it is declared, so inside
    // a themed part of a page they would keep the value from the top of the page.
    tokens: tokens
      .filter((t) => chain(t.id).some((x) => x in changed))
      .map((t) => {
        const target = aliasTarget(valueOf(t.id));
        return {
          id: t.id,
          cssVar: t.cssVar,
          cssValue: target ? `var(${cssVarName(target.split('.'))})` : valueOf(t.id),
          resolved: valueOf(chain(t.id).at(-1)),
        };
      }),
  };
}

/** Alternate themes: one JSON file each in ./themes. */
export function loadThemes(roles = colorRoles(readColorJson()), tokens = loadStaticTokens()) {
  return fs
    .readdirSync(themesDir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) =>
      resolveTheme(
        path.basename(file, '.json'),
        JSON.parse(fs.readFileSync(path.join(themesDir, file), 'utf8')),
        roles,
        tokens
      )
    );
}

/** Light, dark and every alternate theme with all their colours. */
export function allThemes(roles = colorRoles(readColorJson()), tokens = loadStaticTokens()) {
  const base = SCHEMES.map((id) => ({
    id,
    label: id === 'light' ? 'Light' : 'Dark',
    scheme: id,
    colors: Object.fromEntries(roles.map((r) => [r.role, r[id]])),
    tokens: [],
  }));
  return [...base, ...loadThemes(roles, tokens)];
}
