// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  blockersOf,
  modelRequest,
  modelRows,
  profileRequest,
  reasonText,
} from '../src/lib/ml-pipeline-model.js';

test('a preset choice is no override; a differing one is', () => {
  assert.deepEqual(
    profileRequest({ preset: 'legacy', ranker: 'legacy.schema-fields', artifactId: '', note: ' ' }),
    { preset: 'legacy' }
  );
  assert.deepEqual(
    profileRequest({ preset: 'prism', ranker: 'prism.fusion', artifactId: 'a', note: 'x' }),
    { preset: 'prism', note: 'x', artifactId: 'a' }
  );
  assert.deepEqual(
    profileRequest({ preset: 'legacy', ranker: 'prism.direct', artifactId: 'a', note: '' }),
    {
      preset: 'legacy',
      overrides: [
        { slotId: 'schema-field-ranker', implementationId: 'prism.direct', artifactId: 'a' },
      ],
    }
  );
  assert.deepEqual(
    profileRequest({ preset: 'prism', ranker: 'legacy.schema-fields', artifactId: 'a', note: '' }),
    {
      preset: 'prism',
      overrides: [{ slotId: 'schema-field-ranker', implementationId: 'legacy.schema-fields' }],
    }
  );
});

test('known API reasons are shown in German', () => {
  assert.equal(
    reasonText('Commercial use of the artifact is not verified'),
    'Die kommerzielle Nutzung des Artefakts ist nicht belegt.'
  );
  assert.equal(reasonText('something else'), 'something else');
});

const builtIn = {
  implementationId: 'legacy.schema-fields',
  artifactId: null,
  artifactDigest: null,
};
const prism = (implementationId, releaseBlockers = ['x']) => ({
  implementationId,
  artifactId: 'a',
  artifactDigest: 'd',
  releaseBlockers,
});
const profile = (revision, model) => ({
  revision,
  bindings: [{ slotId: 'schema-field-ranker', ...model }],
});
const state = (over = {}) => ({
  activeRevision: 0,
  candidateRevision: null,
  rankerModels: [{ ...builtIn, releaseBlockers: [] }, prism('prism.dual'), prism('prism.fusion')],
  profiles: [profile(1, prism('prism.fusion')), profile(0, builtIn)],
  ...over,
});

test('offers activation only where it can succeed', () => {
  const [first, second, ...rest] = modelRows(state());
  assert.deepEqual([first.name, first.active, first.can], ['Legacy', true, null]);
  assert.deepEqual(
    [second.name, second.active, second.can, second.revision],
    ['Prism', false, 'try', 1]
  );
  assert.equal(rest.length, 0);
  const released = state({
    rankerModels: [{ ...builtIn, releaseBlockers: [] }, prism('prism.fusion', [])],
  });
  assert.equal(modelRows(released)[1].can, 'activate');
  assert.deepEqual(blockersOf(state(), state().profiles[0]), ['x']);
});

test('shows the way back and any variant in use, even when the worker is away', () => {
  const profiles = [profile(2, prism('prism.direct')), profile(0, builtIn)];
  const using = modelRows(state({ activeRevision: 2, profiles }));
  assert.deepEqual([using[0].can, using[0].revision], ['activate', 0]);
  assert.equal(using.find((r) => r.active).name, 'Prism (direkter Pfad)');
  const away = modelRows(
    state({ activeRevision: 2, profiles, rankerModels: [{ ...builtIn, releaseBlockers: [] }] })
  );
  assert.equal(away.filter((r) => r.active).length, 1);
  assert.ok(modelRows(state({ candidateRevision: 1 }))[1].trying);
});

test('a model from the list becomes a valid profile request', () => {
  assert.deepEqual(modelRequest(prism('prism.fusion')), { preset: 'prism', artifactId: 'a' });
});
