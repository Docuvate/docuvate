// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import pg from 'pg';
import type { MigrationInterface } from 'typeorm';

import {
  EXTENSION_MIGRATIONS_TABLE,
  extensionMigrationNames,
  loadExtensionMigrations,
} from '../extensions/extension-migrations.js';
import { buildTypeOrmOptions } from './typeorm-options.js';

function isMigrationCtor(value: unknown): value is new () => MigrationInterface {
  return typeof value === 'function';
}

function registeredTypeOrmMigrationNames(): string[] {
  const opts = buildTypeOrmOptions();
  const migrationsRaw = opts.migrations;
  const migrations = Array.isArray(migrationsRaw) ? migrationsRaw : [];
  const names: string[] = [];
  for (const migrationCtor of migrations) {
    if (!isMigrationCtor(migrationCtor)) {
      continue;
    }
    const instance = new migrationCtor();
    if (instance.name) {
      names.push(instance.name);
    }
  }
  return names;
}

async function pendingFromTable(
  client: pg.PoolClient,
  table: string,
  registered: readonly string[]
): Promise<string[]> {
  if (registered.length === 0) {
    return [];
  }
  const tableCheck = await client.query<{ exists: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = $1
     ) AS exists`,
    [table]
  );
  if (!tableCheck.rows[0]?.exists) {
    return [...registered];
  }
  // Table name is one of two module constants, never user input.
  const applied = await client.query<{ name: string }>(`SELECT name FROM ${table}`);
  const appliedSet = new Set(applied.rows.map((row) => row.name));
  return registered.filter((name) => !appliedSet.has(name));
}

/** Read-only pending migration check for health/readiness (pooled connection, statement timeout). */
export async function listPendingDatabaseMigrationNamesFromPool(
  pool: pg.Pool,
  env: NodeJS.ProcessEnv = process.env
): Promise<string[]> {
  const client = await pool.connect();
  try {
    await client.query(`SET LOCAL statement_timeout = '2000'`);
    const core = await pendingFromTable(client, 'migrations', registeredTypeOrmMigrationNames());
    const extension = await pendingFromTable(
      client,
      EXTENSION_MIGRATIONS_TABLE,
      extensionMigrationNames(loadExtensionMigrations(env))
    );
    return [...core, ...extension];
  } finally {
    client.release();
  }
}

/** Names of TypeORM migrations registered in the app but not yet applied to the database. */
export async function listPendingDatabaseMigrationNames(): Promise<string[]> {
  const url = process.env['DATABASE_URL'];
  if (!url) {
    throw new Error('DATABASE_URL is required');
  }
  const pool = new pg.Pool({ connectionString: url, max: 1 });
  try {
    return await listPendingDatabaseMigrationNamesFromPool(pool);
  } finally {
    await pool.end();
  }
}
