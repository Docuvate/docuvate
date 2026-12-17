// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createCipheriv, randomBytes, scryptSync } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { openSecret, openSecretDetailed, sealSecret } from './secret-box.js';

const PURPOSE = 'test-purpose';
const envA = { DOCUVATE_CONNECTOR_SECRETS_KEY: 'key-a' };
const envRotated = {
  DOCUVATE_CONNECTOR_SECRETS_KEY: 'key-b',
  DOCUVATE_CONNECTOR_SECRETS_KEY_PREVIOUS: 'key-a',
};

function sealV0(plaintext: string, secret: string): Buffer {
  const key = scryptSync(secret, PURPOSE, 32);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]);
}

describe('secret box', () => {
  it('round-trips with the current key', () => {
    const blob = sealSecret(Buffer.from('hello'), PURPOSE, envA);
    expect(blob[0]).toBe(1);
    expect(openSecretDetailed(blob, PURPOSE, envA)).toEqual({
      plaintext: Buffer.from('hello'),
      stale: false,
    });
  });

  it('reads values sealed with a previous key and marks them stale', () => {
    const blob = sealSecret(Buffer.from('hello'), PURPOSE, envA);
    const opened = openSecretDetailed(blob, PURPOSE, envRotated);
    expect(opened.plaintext.toString()).toBe('hello');
    expect(opened.stale).toBe(true);
  });

  it('reads the format written before key ids existed', () => {
    for (let i = 0; i < 20; i++) {
      const blob = sealV0('old-format', 'key-a');
      expect(openSecret(blob, PURPOSE, envRotated).toString()).toBe('old-format');
    }
  });

  it('fails for an unknown key and for another purpose', () => {
    const blob = sealSecret(Buffer.from('hello'), PURPOSE, envA);
    expect(() => openSecret(blob, PURPOSE, { DOCUVATE_CONNECTOR_SECRETS_KEY: 'other' })).toThrow();
    expect(() => openSecret(blob, 'other-purpose', envA)).toThrow();
  });
});
