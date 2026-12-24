// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Finds the colours of code for CodeBlock, in the Storybook and in the build of the website. */
import { createHighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

/** Later entries win. The part a scope plays; the colours are in codeBlock.css. */
const ROLES = [
  ['mark', ['punctuation', 'meta.brace', 'keyword.operator']],
  ['comment', ['comment', 'punctuation.definition.comment']],
  ['string', ['string', 'punctuation.definition.string']],
  ['text', ['string.unquoted.argument.shell', 'string.unquoted.plain.out.yaml']],
  ['value', ['constant', 'variable.other.normal.shell', 'punctuation.definition.variable.shell']],
  [
    'keyword',
    ['keyword.control', 'keyword.operator.new', 'keyword.operator.expression', 'storage'],
  ],
  [
    'mark',
    [
      'storage.type.function.arrow',
      'punctuation.section.embedded',
      'punctuation.definition.template-expression',
      'punctuation.definition.tag',
    ],
  ],
  [
    'name',
    [
      'entity.name.function',
      'entity.name.type',
      'entity.name.command',
      'entity.name.tag',
      'support.function',
      'support.class',
      'support.type.property-name.json',
      'new.expr entity.name',
    ],
  ],
  ['mark', ['punctuation.support.type.property-name']],
];
// Shiki hands back colours, so every role gets a number written as one.
const NAMES = ['text', 'mark', 'comment', 'string', 'value', 'keyword', 'name'];
const colour = (role) => `#00000${NAMES.indexOf(role)}`;
const theme = {
  name: 'roles',
  type: 'light',
  fg: colour('text'),
  bg: '#ffffff',
  settings: ROLES.map(([role, scope]) => ({ scope, settings: { foreground: colour(role) } })),
};

const LANGUAGES = {
  dart: () => import('shiki/langs/dart.mjs'),
  json: () => import('shiki/langs/json.mjs'),
  shell: () => import('shiki/langs/shellscript.mjs'),
  template: () => import('@shikijs/langs/es-tag-html'),
  typescript: () => import('shiki/langs/typescript.mjs'),
  yaml: () => import('shiki/langs/yaml.mjs'),
};
const GRAMMAR = { shell: 'shellscript', template: 'typescript' };
let highlighter;

/**
 * The coloured parts of every line as [text, role]. `template` is the inside of an html`…` template,
 * which is what the examples of the Storybook are.
 */
export async function highlight(code, language) {
  highlighter ??= createHighlighterCore({
    themes: [theme],
    langs: [],
    engine: createJavaScriptRegexEngine(),
  });
  const shiki = await highlighter;
  await shiki.loadLanguage(LANGUAGES[language]());

  const [before, after] = language === 'template' ? ['html`', '`'] : ['', ''];
  const whole = before + code + after;
  // The grammar knows no component in place of a tag, so it reads a tag name of the same length.
  const read = after ? whole.replace(/(<\/?)\$\{(\w+)\}/g, '$1XX$2X') : whole;
  const end = before.length + code.length;
  return shiki
    .codeToTokensBase(read, { lang: GRAMMAR[language] ?? language, theme: 'roles' })
    .map((line) =>
      line
        .map(({ content, offset, color }) => {
          const text = whole.slice(
            Math.max(offset, before.length),
            Math.min(offset + content.length, end)
          );
          const role = NAMES[Number(color.slice(1))];
          // The grammar takes the braces for a tag and the word html for a comment.
          if (after && /^\s*(\$\{|\})+\s*$/.test(text)) return [text, 'mark'];
          return [text, after && /^\s*html$/.test(text) ? 'name' : role];
        })
        .filter(([text]) => text)
    );
}
