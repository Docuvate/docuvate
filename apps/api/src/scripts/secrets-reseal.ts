// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import pg from 'pg';

import { resealOidcClientSecret } from '../modules/auth/infrastructure/oidc-client-secret.codec.js';
import { resealConnectorCredentials } from '../modules/connectors/infrastructure/connector-secrets.codec.js';

/**
 * Re-encrypts stored connector credentials, mail OAuth app secrets and OIDC client secrets with the current
 * DOCUVATE_CONNECTOR_SECRETS_KEY. Run after moving the old key to
 * DOCUVATE_CONNECTOR_SECRETS_KEY_PREVIOUS; afterwards the previous key can be removed.
 * Idempotent. `--dry-run` only counts.
 */
interface Target {
  table: string;
  idColumn: string;
  column: string;
  reseal: (blob: Buffer) => Buffer | null;
}

const TARGETS: Target[] = [
  {
    table: 'connector_installations',
    idColumn: 'id',
    column: 'credentials_encrypted',
    reseal: resealConnectorCredentials,
  },
  {
    table: 'installation_oidc_provider',
    idColumn: 'id',
    column: 'client_secret_encrypted',
    reseal: resealOidcClientSecret,
  },
  {
    // Google and Microsoft client secrets entered in the app (same codec as connector credentials).
    table: 'connector_oauth_apps',
    idColumn: 'provider',
    column: 'client_secret_encrypted',
    reseal: resealConnectorCredentials,
  },
];

interface TableResult {
  changed: number;
  total: number;
  failed: number;
}

function resealRow(target: Target, id: string, blob: Buffer): Buffer | null | 'failed' {
  try {
    return target.reseal(blob);
  } catch {
    process.stderr.write(`${target.table} ${id}: cannot be decrypted with any key\n`);
    return 'failed';
  }
}

async function resealTable(pool: pg.Pool, target: Target, dryRun: boolean): Promise<TableResult> {
  const result: TableResult = { changed: 0, total: 0, failed: 0 };
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const rows = await client.query<{ id: string; blob: Buffer | null }>(
      `SELECT ${target.idColumn} AS id, ${target.column} AS blob FROM public.${target.table} FOR UPDATE`
    );
    for (const row of rows.rows) {
      if (!row.blob) continue;
      result.total++;
      const next = resealRow(target, row.id, row.blob);
      if (next === 'failed') {
        result.failed++;
        continue;
      }
      if (!next) continue;
      result.changed++;
      if (!dryRun) {
        await client.query(
          `UPDATE public.${target.table} SET ${target.column} = $2 WHERE ${target.idColumn} = $1`,
          [row.id, next]
        );
      }
    }
    await client.query(dryRun ? 'ROLLBACK' : 'COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const url = process.env['DATABASE_URL'];
  if (!url) throw new Error('DATABASE_URL is required');
  const pool = new pg.Pool({ connectionString: url });
  let failed = 0;
  try {
    for (const target of TARGETS) {
      const result = await resealTable(pool, target, dryRun);
      failed += result.failed;
      const verb = dryRun ? 'would be re-encrypted' : 're-encrypted';
      process.stderr.write(
        `${target.table}: ${String(result.changed)} of ${String(result.total)} ${verb}\n`
      );
    }
  } finally {
    await pool.end();
  }
  if (failed) {
    throw new Error(
      `${String(failed)} value(s) could not be decrypted; keep the previous key until fixed`
    );
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  process.stderr.write(`secrets:reseal failed: ${message}\n`);
  process.exit(1);
});
