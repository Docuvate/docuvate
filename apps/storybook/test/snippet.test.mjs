// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readable } from '../.storybook/snippet.js';

test('fills in the arguments and drops what belongs to the test', () => {
  const source =
    "import { fn } from 'storybook/test';\n\nconst Primary = ({ label, ...args }) => html`<${Btn} ...${args}>${label}</${Btn}>`;";
  const args = { label: 'Speichern', kind: 'primary', icon: '', disabled: true, onClick() {} };
  assert.equal(readable(source, args, 'de'), '<${Btn} kind="primary" disabled>Speichern</${Btn}>');
});

test('keeps one language and the outer indentation', () => {
  const source = [
    'const Kinds = (_, context) => {',
    '  const t = words(context);',
    '  return html`<div>',
    "      <${Field} label=${t('Titel', 'Title')} />",
    "      <b>${t('Neu', 'It\\'s new')}</b>",
    '    </div>`;',
    '};',
  ].join('\n');
  assert.equal(
    readable(source, {}, 'de'),
    ['<div>', '      <${Field} label="Titel" />', '      <b>Neu</b>', '    </div>']
      .map((l, i) => (i ? l.slice(4) : l))
      .join('\n')
  );
  assert.match(readable(source, {}, 'en'), /label="Title"/);
});

test('leaves code that is more than a template as it is', () => {
  const source = 'const Roles = () => {\n  const all = roles();\n  return html`<p>${all}</p>`;\n};';
  assert.equal(readable(source, {}, 'de'), source);
});
