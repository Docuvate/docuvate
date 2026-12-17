// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** Values that ship in examples or old compose files and therefore must never protect real data. */
const WORKER_SECRET_DEV_DEFAULT = 'worker-shared-secret';
const CONNECTOR_KEY_DEV_DEFAULT = 'dev-insecure-connector-secrets-key-change-me';
const KNOWN_DEFAULTS = new Set([
  WORKER_SECRET_DEV_DEFAULT,
  CONNECTOR_KEY_DEV_DEFAULT,
  'local-dev-connector-secrets-key!!',
  'dev-change-me-32-chars-minimum!!',
  'REPLACE',
]);
const PLACEHOLDER = /change[-_]?me|replace[-_]?with|^replace$|placeholder|your[-_]?secret/i;
const MIN_LENGTH = 32;

function isProduction(env: NodeJS.ProcessEnv): boolean {
  return (env['NODE_ENV'] ?? 'development') === 'production';
}

function read(env: NodeJS.ProcessEnv, name: string): string {
  return env[name]?.trim() ?? '';
}

/** Shared secret the API sends to the worker (`X-Worker-Secret`). */
export function workerSecret(env: NodeJS.ProcessEnv = process.env): string {
  return read(env, 'WORKER_SECRET') || WORKER_SECRET_DEV_DEFAULT;
}

/**
 * Keys for secrets stored in the database (connector credentials, OIDC client secrets) and for
 * signing OAuth state. The first key encrypts; all keys decrypt, so a key can be rotated by moving
 * the old one to DOCUVATE_CONNECTOR_SECRETS_KEY_PREVIOUS (comma separated) and running
 * `secrets:reseal`.
 */
export function connectorSecretKeys(env: NodeJS.ProcessEnv = process.env): string[] {
  const current = read(env, 'DOCUVATE_CONNECTOR_SECRETS_KEY') || CONNECTOR_KEY_DEV_DEFAULT;
  const previous = read(env, 'DOCUVATE_CONNECTOR_SECRETS_KEY_PREVIOUS')
    .split(',')
    .map((v) => v.trim())
    .filter((v) => v && v !== current);
  return [current, ...previous];
}

function isWeakSecret(value: string): boolean {
  const v = value.trim();
  return v.length < MIN_LENGTH || KNOWN_DEFAULTS.has(v) || PLACEHOLDER.test(v);
}

/** Names of secrets that are missing or weak; empty outside production. */
export function weakRuntimeSecrets(env: NodeJS.ProcessEnv = process.env): string[] {
  if (!isProduction(env)) return [];
  const weak: string[] = [];
  if (isWeakSecret(read(env, 'WORKER_SECRET'))) weak.push('WORKER_SECRET');
  if (isWeakSecret(read(env, 'DOCUVATE_CONNECTOR_SECRETS_KEY'))) {
    weak.push('DOCUVATE_CONNECTOR_SECRETS_KEY');
  }
  return weak;
}

/** Refuses to start a production API whose service secrets are unset, short or published defaults. */
export function assertRuntimeSecrets(env: NodeJS.ProcessEnv = process.env): void {
  const weak = weakRuntimeSecrets(env);
  if (!weak.length) return;
  throw new Error(
    `${weak.join(' and ')} must be set to a random value of at least ${String(MIN_LENGTH)} characters in ` +
      'production (for example: openssl rand -hex 32). WORKER_SECRET must be the same for the API ' +
      'and the worker. If DOCUVATE_CONNECTOR_SECRETS_KEY was a default until now, set the new key and ' +
      'put the old value into DOCUVATE_CONNECTOR_SECRETS_KEY_PREVIOUS so stored connector credentials ' +
      'stay readable, then run `node dist/scripts/secrets-reseal.js`. See docs/threat-model.md (G1).'
  );
}
