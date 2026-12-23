// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { availableSections } from '../src/extensions.js';
import { addTexts, errorText } from '../src/i18n.js';

test('extension sections stay out of the menu while they are not available', async () => {
  const sections = [
    { id: 'plain' },
    { id: 'on', available: async () => true },
    { id: 'off', available: async () => false },
    {
      id: 'broken',
      available: async () => {
        throw new Error('no answer');
      },
    },
  ];
  assert.deepEqual(
    (await availableSections(sections, {})).map((s) => s.id),
    ['plain', 'on']
  );
});

test('an extension brings the texts for its own error keys', () => {
  assert.equal(errorText({ key: 'sample.errors.nope' }, null), null);
  addTexts({ 'sample.errors.nope': 'Das geht hier nicht.' });
  addTexts(undefined);
  assert.equal(errorText({ key: 'sample.errors.nope' }, null), 'Das geht hier nicht.');
});
