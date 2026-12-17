// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import {
  assertRuntimeSecrets,
  connectorSecretKeys,
  weakRuntimeSecrets,
  workerSecret,
} from './runtime-secrets.js';

const strong = 'a'.repeat(16) + 'b'.repeat(16) + 'c';

describe('runtime secrets', () => {
  it('allows defaults outside production', () => {
    expect(weakRuntimeSecrets({ NODE_ENV: 'development' })).toEqual([]);
    expect(workerSecret({})).toBe('worker-shared-secret');
  });

  it('refuses missing, short and published values in production', () => {
    expect(weakRuntimeSecrets({ NODE_ENV: 'production' })).toEqual([
      'WORKER_SECRET',
      'DOCUVATE_CONNECTOR_SECRETS_KEY',
    ]);
    expect(
      weakRuntimeSecrets({
        NODE_ENV: 'production',
        WORKER_SECRET: 'worker-shared-secret',
        DOCUVATE_CONNECTOR_SECRETS_KEY: 'local-dev-connector-secrets-key!!',
      })
    ).toHaveLength(2);
    expect(() => {
      assertRuntimeSecrets({ NODE_ENV: 'production', WORKER_SECRET: strong });
    }).toThrow(/DOCUVATE_CONNECTOR_SECRETS_KEY/);
  });

  it('accepts random values', () => {
    expect(() => {
      assertRuntimeSecrets({
        NODE_ENV: 'production',
        WORKER_SECRET: strong,
        DOCUVATE_CONNECTOR_SECRETS_KEY: strong + 'x',
      });
    }).not.toThrow();
  });

  it('lists the current key first and previous keys after it', () => {
    expect(
      connectorSecretKeys({
        DOCUVATE_CONNECTOR_SECRETS_KEY: 'new',
        DOCUVATE_CONNECTOR_SECRETS_KEY_PREVIOUS: 'old1, new ,old2',
      })
    ).toEqual(['new', 'old1', 'old2']);
  });
});
