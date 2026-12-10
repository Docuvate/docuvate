// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { DataSource } from 'typeorm';

import {
  buildExtensionMigrationOptions,
  loadExtensionMigrations,
} from '../extensions/extension-migrations.js';
import AppDataSource from './data-source.js';
import { ensureMigrationBaseline } from './ensure-migration-baseline.js';
import { buildTypeOrmOptions } from './typeorm-options.js';

/** Apply pending core TypeORM migrations, then those of the configured extension. */
export async function runDatabaseMigrations(env: NodeJS.ProcessEnv = process.env): Promise<void> {
  const extensionMigrations = loadExtensionMigrations(env);

  const ds = await AppDataSource.initialize();
  try {
    await ensureMigrationBaseline(ds);
    await ds.runMigrations();
  } finally {
    await ds.destroy();
  }

  if (extensionMigrations.length === 0) {
    return;
  }
  const extensionDs = await new DataSource(
    buildExtensionMigrationOptions(buildTypeOrmOptions(), extensionMigrations)
  ).initialize();
  try {
    await extensionDs.runMigrations();
  } finally {
    await extensionDs.destroy();
  }
}
