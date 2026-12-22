// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { profileRequest, reasonText } from '../src/lib/ml-pipeline-model.js';

test('a preset choice is no override; a differing one is', () => {
  assert.deepEqual(
    profileRequest({ preset: 'legacy', ranker: 'legacy.schema-fields', artifactId: '', note: ' ' }),
    { preset: 'legacy' }
  );
  assert.deepEqual(
    profileRequest({ preset: 'prism', ranker: 'prism.dual', artifactId: 'a', note: 'x' }),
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
