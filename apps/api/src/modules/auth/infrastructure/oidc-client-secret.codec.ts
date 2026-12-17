// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { openSecret, openSecretDetailed, sealSecret } from '../../../shared/infrastructure/crypto/secret-box.js';

const PURPOSE = 'docuvate-installation-oidc-v1';

export function encryptOidcClientSecret(clientSecret: string): Buffer {
  return sealSecret(Buffer.from(clientSecret, 'utf8'), PURPOSE);
}

export function decryptOidcClientSecret(blob: Buffer): string {
  return openSecret(blob, PURPOSE).toString('utf8');
}

/** For `secrets:reseal`: re-encrypts with the current key when the value used an old key or format. */
export function resealOidcClientSecret(blob: Buffer): Buffer | null {
  const opened = openSecretDetailed(blob, PURPOSE);
  return opened.stale ? sealSecret(opened.plaintext, PURPOSE) : null;
}
