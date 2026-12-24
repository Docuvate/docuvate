// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
const STRING = `'((?:[^'\\\\]|\\\\.)*)'`;
const WORDS = new RegExp(
  `(?:\\bt|\\bwords\\(context\\))\\(\\s*${STRING},\\s*${STRING}\\s*\\)`,
  'g'
);
const TEMPLATE = /^const \w+ = \([^=]*\) =>\s*(?:\{\s*return )?html`([\s\S]*)`;?(?:\s*\};?)?$/;

const attribute = ([name, value]) =>
  value === true ? name : `${name}=${typeof value === 'string' ? `"${value}"` : `\${${value}}`}`;

/**
 * The code of an example as someone would write it: one language, the arguments filled in, and only
 * the template where the story is nothing else.
 */
export function readable(source, args, locale) {
  const { label, ...rest } = args;
  const attributes = (all) =>
    Object.entries(all)
      .filter(([, value]) => value && typeof value !== 'function')
      .map(attribute)
      .join(' ');
  const labelIsText = />\$\{label\}</.test(source);
  const code = source
    .replace(/^import .*\n+/gm, '')
    .replace(/^\s*const t = words\(context\);\n/m, '')
    .replace(WORDS, (_, de, en) => `'${locale === 'en' ? en : de}'`)
    .replace(/ key=\$\{context\.globals\.locale\}/g, '')
    .replace(/=\$\{'([^'"]*)'\}/g, '="$1"')
    .replace(/\$\{'([^']*)'\}/g, '$1')
    .replace(/ ?\.\.\.\$\{args\}/g, () => {
      const text = attributes(labelIsText ? rest : args);
      return text && ` ${text}`;
    })
    .replace(/>\$\{label\}</g, () => `>${label}<`)
    .trim();
  const lines = (TEMPLATE.exec(code)?.[1] ?? code).split('\n');
  const indent = Math.min(
    ...lines.slice(1).map((line) => (line.trim() ? line.search(/\S/) : Infinity))
  );
  const last = lines.at(-1).search(/\S/);
  const shift = lines.length > 1 && last === indent ? indent : 0;
  return lines.map((line, i) => (i ? line.slice(shift) : line)).join('\n');
}
