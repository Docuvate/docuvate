// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { availableSections, deletionNotice, loadRights, loadVersions } from '../src/extensions.js';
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

test('the settings show the version of the core and of an extension', async () => {
  const core = { version: '0.1.0', revision: 'abc' };
  const own = { label: 'Enterprise Edition', version: '0.2.0', revision: 'def' };
  const ctx = { api: async () => core };
  const shown = [{ label: 'Community Edition', ...core }];
  assert.deepEqual(await loadVersions(ctx, null), shown);
  assert.deepEqual(await loadVersions(ctx, { versions: async () => [own] }), [...shown, own]);
  const broken = {
    versions: async () => {
      throw new Error('no answer');
    },
  };
  assert.deepEqual(await loadVersions(ctx, broken), shown);
});

test('an extension brings the texts for its own error keys', () => {
  assert.equal(errorText({ key: 'sample.errors.nope' }, null), null);
  addTexts({ 'sample.errors.nope': 'Das geht hier nicht.' });
  addTexts(undefined);
  assert.equal(errorText({ key: 'sample.errors.nope' }, null), 'Das geht hier nicht.');
});

test('an extension can say why documents cannot be deleted; its failure does not block', async () => {
  const beforeDelete = async (ids) => (ids.includes('a') ? 'Noch gebraucht.' : null);
  assert.equal(await deletionNotice(['a'], {}, { beforeDelete }), 'Noch gebraucht.');
  assert.equal(await deletionNotice(['b'], {}, { beforeDelete }), null);
  assert.equal(await deletionNotice(['a'], {}, null), null);
  const broken = {
    beforeDelete: async () => {
      throw new Error('no answer');
    },
  };
  assert.equal(await deletionNotice(['a'], {}, broken), null);
});

test('rights come from the extension; without an answer nothing is held back', async () => {
  const mine = { folders: {}, documents: {} };
  assert.equal(await loadRights({}, { rights: async () => mine }), mine);
  assert.equal(await loadRights({}, null), null);
  const broken = {
    rights: async () => {
      throw new Error('offline');
    },
  };
  assert.equal(await loadRights({}, broken), null);
});
