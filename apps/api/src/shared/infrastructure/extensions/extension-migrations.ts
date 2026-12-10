// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DataSourceOptions, MigrationInterface } from 'typeorm';

import { loadExtensionEntry } from './extension-entry.js';

/** Applied extension migrations are recorded here, apart from the core `migrations` table. */
export const EXTENSION_MIGRATIONS_TABLE = 'extension_migrations';

export type ExtensionMigrationClass = new () => MigrationInterface;

function isMigrationClass(candidate: unknown): candidate is ExtensionMigrationClass {
  return typeof candidate === 'function' && /\d{14}$/.test(candidate.name);
}

/**
 * Migration classes from the extension's reserved `migrations` export ([] when none).
 * TypeORM reads the timestamp from the end of each class name, so every class name must
 * end in 14 digits. Extensions may reference core tables; core never references theirs.
 */
export function loadExtensionMigrations(env: NodeJS.ProcessEnv): ExtensionMigrationClass[] {
  const entry = loadExtensionEntry(env);
  const raw = entry?.exports.get('migrations');
  if (!entry || raw === undefined) {
    return [];
  }
  if (!Array.isArray(raw)) {
    throw new Error(`Extension at "${entry.path}" exports "migrations" that is not an array.`);
  }
  const migrations: unknown[] = raw;
  return migrations.map((candidate, index) => {
    if (!isMigrationClass(candidate)) {
      throw new Error(
        `Extension at "${entry.path}": migrations[${String(index)}] must be a migration class ` +
          'whose name ends in a 14-digit timestamp.'
      );
    }
    return candidate;
  });
}

/** Data source options for extension migrations: same database, own history table, no entities. */
export function buildExtensionMigrationOptions(
  core: DataSourceOptions,
  migrations: ExtensionMigrationClass[]
): DataSourceOptions {
  return {
    ...core,
    entities: [],
    migrations,
    migrationsTableName: EXTENSION_MIGRATIONS_TABLE,
  };
}

/** Instantiated names, as TypeORM records them in the history table. */
export function extensionMigrationNames(migrations: ExtensionMigrationClass[]): string[] {
  return migrations.map((Migration) => new Migration().name ?? Migration.name);
}
