// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  buildExtensionMigrationOptions,
  EXTENSION_MIGRATIONS_TABLE,
  extensionMigrationNames,
  loadExtensionMigrations,
} from './extension-migrations.js';

describe('extension migrations', () => {
  let directory: string;
  const entry = (name: string, body: string): string => {
    const path = join(directory, `${name}.js`);
    writeFileSync(path, body);
    return path;
  };

  beforeAll(() => {
    directory = mkdtempSync(join(tmpdir(), 'docuvate-extension-migrations-'));
  });

  afterAll(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('is empty without an extension or without a migrations export', () => {
    expect(loadExtensionMigrations({})).toEqual([]);
    const modulesOnly = entry('modules-only', 'module.exports = { NotesModule: class {} };\n');
    expect(loadExtensionMigrations({ DOCUVATE_EXTENSION_PATH: modulesOnly })).toEqual([]);
  });

  it('returns the exported migration classes in order', () => {
    const path = entry(
      'ordered',
      [
        'class NotesTable20991231120000 { constructor() { this.name = "NotesTable20991231120000"; } }',
        'class NotesIndex20991231130000 {}',
        'module.exports = { migrations: [NotesTable20991231120000, NotesIndex20991231130000] };',
      ].join('\n')
    );
    const migrations = loadExtensionMigrations({ DOCUVATE_EXTENSION_PATH: path });
    expect(extensionMigrationNames(migrations)).toEqual([
      'NotesTable20991231120000',
      'NotesIndex20991231130000',
    ]);
  });

  it.each([
    ['not an array', 'module.exports = { migrations: {} };\n', /not an array/],
    ['no timestamp', 'module.exports = { migrations: [class Notes {}] };\n', /migrations\[0\]/],
    ['not a class', 'module.exports = { migrations: ["x20991231120000"] };\n', /migrations\[0\]/],
  ])('stops on an invalid migrations export (%s)', (name, body, message) => {
    const path = entry(name.replace(/\s/g, '-'), body);
    expect(() => loadExtensionMigrations({ DOCUVATE_EXTENSION_PATH: path })).toThrow(message);
  });

  it('runs against the core database with its own history table and no entities', () => {
    class Notes20991231120000 {
      up(): Promise<void> {
        return Promise.resolve();
      }
      down(): Promise<void> {
        return Promise.resolve();
      }
    }
    const options = buildExtensionMigrationOptions(
      { type: 'postgres', url: 'postgres://db/docuvate', entities: ['dist/**/*.entity.js'] },
      [Notes20991231120000]
    );
    expect(options).toMatchObject({
      type: 'postgres',
      url: 'postgres://db/docuvate',
      entities: [],
      migrations: [Notes20991231120000],
      migrationsTableName: EXTENSION_MIGRATIONS_TABLE,
    });
  });
});
