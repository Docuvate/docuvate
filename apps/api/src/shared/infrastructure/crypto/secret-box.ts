// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync } from 'node:crypto';

import { connectorSecretKeys } from './runtime-secrets.js';

/**
 * AES-256-GCM for small secrets stored in the database.
 *
 * Format v1: 0x01 | key id (8 bytes) | iv (12) | tag (16) | ciphertext.
 * Format v0 (before key rotation): iv (12) | tag (16) | ciphertext. Still read, never written.
 * The purpose string is the scrypt salt, so connector and OIDC secrets use different keys.
 */
const VERSION = 0x01;
const KEY_ID_LENGTH = 8;
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

interface DerivedKey {
  id: Buffer;
  key: Buffer;
}

const cache = new Map<string, DerivedKey>();

function derive(secret: string, purpose: string): DerivedKey {
  const cacheKey = `${purpose}\u0000${secret}`;
  let entry = cache.get(cacheKey);
  if (!entry) {
    const key = scryptSync(secret, purpose, 32);
    const id = createHash('sha256').update(key).digest().subarray(0, KEY_ID_LENGTH);
    entry = { id, key };
    cache.set(cacheKey, entry);
  }
  return entry;
}

function keys(purpose: string, env?: NodeJS.ProcessEnv): DerivedKey[] {
  return connectorSecretKeys(env).map((secret) => derive(secret, purpose));
}

function decryptWith(key: Buffer, iv: Buffer, tag: Buffer, ciphertext: Buffer): Buffer | null {
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch {
    return null;
  }
}

export function sealSecret(plaintext: Buffer, purpose: string, env?: NodeJS.ProcessEnv): Buffer {
  // connectorSecretKeys always yields the current key first.
  const current = keys(purpose, env)[0];
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv('aes-256-gcm', current.key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return Buffer.concat([Buffer.from([VERSION]), current.id, iv, cipher.getAuthTag(), ciphertext]);
}

interface OpenedSecret {
  plaintext: Buffer;
  /** True when the value is not encrypted with the current key in the current format. */
  stale: boolean;
}

export function openSecretDetailed(
  blob: Buffer,
  purpose: string,
  env?: NodeJS.ProcessEnv
): OpenedSecret {
  const all = keys(purpose, env);
  const headerLength = 1 + KEY_ID_LENGTH + IV_LENGTH + TAG_LENGTH;
  if (blob.length >= headerLength && blob[0] === VERSION) {
    const id = blob.subarray(1, 1 + KEY_ID_LENGTH);
    const index = all.findIndex((k) => k.id.equals(id));
    if (index !== -1) {
      const match = all[index];
      const ivStart = 1 + KEY_ID_LENGTH;
      const plaintext = decryptWith(
        match.key,
        blob.subarray(ivStart, ivStart + IV_LENGTH),
        blob.subarray(ivStart + IV_LENGTH, headerLength),
        blob.subarray(headerLength)
      );
      if (plaintext) return { plaintext, stale: index !== 0 };
    }
  }
  // v0: random IV first. GCM authentication tells which key (if any) is right.
  const iv = blob.subarray(0, IV_LENGTH);
  const tag = blob.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
  const ciphertext = blob.subarray(IV_LENGTH + TAG_LENGTH);
  for (const k of all) {
    const plaintext = decryptWith(k.key, iv, tag, ciphertext);
    if (plaintext) return { plaintext, stale: true };
  }
  throw new Error(
    'Stored secret cannot be decrypted with DOCUVATE_CONNECTOR_SECRETS_KEY or ' +
      'DOCUVATE_CONNECTOR_SECRETS_KEY_PREVIOUS'
  );
}

export function openSecret(blob: Buffer, purpose: string, env?: NodeJS.ProcessEnv): Buffer {
  return openSecretDetailed(blob, purpose, env).plaintext;
}
