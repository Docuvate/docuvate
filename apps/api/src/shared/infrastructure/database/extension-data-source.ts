// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { DataSource } from 'typeorm';

import {
  buildExtensionMigrationOptions,
  loadExtensionMigrations,
} from '../extensions/extension-migrations.js';
import { buildTypeOrmOptions } from './typeorm-options.js';

/**
 * TypeORM CLI entry for extension migrations (status, revert):
 * TYPEORM_DATA_SOURCE=apps/api/dist/shared/infrastructure/database/extension-data-source.js
 */
const ExtensionDataSource = new DataSource(
  buildExtensionMigrationOptions(buildTypeOrmOptions(), loadExtensionMigrations(process.env))
);

export default ExtensionDataSource;
