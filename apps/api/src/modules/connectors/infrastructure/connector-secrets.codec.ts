// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { parseString, recordFromUnknown } from '../../../shared/domain/row-parse.js';
import { openSecret, openSecretDetailed, sealSecret } from '../../../shared/infrastructure/crypto/secret-box.js';
import type { ConnectorConfigurationInput } from '../domain/connector.types.js';

function parseConnectorConfigurationInput(value: unknown): ConnectorConfigurationInput {
  const record = recordFromUnknown(value);
  if (!record) {
    throw new Error('Invalid connector credentials payload');
  }
  const out: ConnectorConfigurationInput = {};
  for (const [key, entry] of Object.entries(record)) {
    out[key] = parseString(entry);
  }
  return out;
}

const PURPOSE = 'docuvate-connector-installations-v1';

export function encryptConnectorCredentials(credentials: ConnectorConfigurationInput): Buffer {
  return sealSecret(Buffer.from(JSON.stringify(credentials), 'utf8'), PURPOSE);
}

export function decryptConnectorCredentials(blob: Buffer): ConnectorConfigurationInput {
  return parseConnectorConfigurationInput(JSON.parse(openSecret(blob, PURPOSE).toString('utf8')));
}

/** For `secrets:reseal`: re-encrypts with the current key when the value used an old key or format. */
export function resealConnectorCredentials(blob: Buffer): Buffer | null {
  const opened = openSecretDetailed(blob, PURPOSE);
  return opened.stale ? sealSecret(opened.plaintext, PURPOSE) : null;
}
