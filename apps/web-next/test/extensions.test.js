// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { availableSections } from '../src/extensions.js';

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
