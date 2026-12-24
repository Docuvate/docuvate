// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import {
  parseNumber,
  parseOptionalString,
  parseString,
  recordFromUnknown,
} from '../../../../../shared/domain/row-parse.js';
import { connectorSecretKeys } from '../../../../../shared/infrastructure/crypto/runtime-secrets.js';
import type { ConnectorPluginId } from '../../../domain/connector.types.js';

interface MailOAuthStatePayload {
  pluginId: Extract<ConnectorPluginId, 'gmail' | 'outlook'>;
  userId: string;
  /** The signed-in person who started the flow; only they may complete it. */
  actorId: string;
  displayName: string;
  accountHint?: string;
  /** Settings chosen before sign-in (folder, target folder, labels, start date); stored with the account. */
  settings?: Record<string, string>;
  nonce: string;
  codeVerifier: string;
  issuedAtMs: number;
}

function sign(payloadB64: string, secret = connectorSecretKeys()[0] ?? ''): string {
  return createHmac('sha256', secret).update(payloadB64).digest('base64url');
}

/** Accepts state signed with the current or a previous key, so a key rotation does not break sign-ins in flight. */
function signatureValid(payloadB64: string, signature: string): boolean {
  const a = Buffer.from(signature);
  return connectorSecretKeys().some((secret) => {
    const b = Buffer.from(sign(payloadB64, secret));
    return a.length === b.length && timingSafeEqual(a, b);
  });
}

export function encodeMailOAuthState(payload: MailOAuthStatePayload): string {
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = sign(payloadB64);
  return `${payloadB64}.${signature}`;
}

export function decodeMailOAuthState(state: string): MailOAuthStatePayload | null {
  const [payloadB64, signature] = state.split('.');
  if (!payloadB64 || !signature) {
    return null;
  }
  if (!signatureValid(payloadB64, signature)) {
    return null;
  }
  try {
    const raw: unknown = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    const parsed = parseMailOAuthStatePayload(raw);
    if (!parsed) {
      return null;
    }
    if (Date.now() - parsed.issuedAtMs > 15 * 60 * 1000) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseMailOAuthStatePayload(value: unknown): MailOAuthStatePayload | null {
  const row = recordFromUnknown(value);
  if (!row) {
    return null;
  }
  const pluginId = row.pluginId;
  if (pluginId !== 'gmail' && pluginId !== 'outlook') {
    return null;
  }
  const userId = parseString(row.userId);
  const actorId = parseString(row.actorId);
  const displayName = parseString(row.displayName);
  const nonce = parseString(row.nonce);
  const codeVerifier = parseString(row.codeVerifier);
  const issuedAtMs = parseNumber(row.issuedAtMs, Number.NaN);
  if (
    !userId ||
    !actorId ||
    !displayName ||
    !nonce ||
    !codeVerifier ||
    !Number.isFinite(issuedAtMs)
  ) {
    return null;
  }
  const accountHint = parseOptionalString(row.accountHint);
  const settingsRow = recordFromUnknown(row.settings);
  const settings = settingsRow
    ? Object.fromEntries(Object.entries(settingsRow).map(([k, v]) => [k, parseString(v)]))
    : undefined;
  return {
    settings,
    pluginId,
    userId,
    actorId,
    displayName,
    accountHint: accountHint ?? undefined,
    nonce,
    codeVerifier,
    issuedAtMs,
  };
}

export function newOAuthNonce(): string {
  return randomBytes(16).toString('hex');
}
