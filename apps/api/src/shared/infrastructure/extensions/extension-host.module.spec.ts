// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ExtensionHostModule } from './extension-host.module.js';

describe('ExtensionHostModule', () => {
  let directory: string;
  let entry: string;
  let emptyEntry: string;
  let migrationsOnlyEntry: string;

  beforeAll(() => {
    directory = mkdtempSync(join(tmpdir(), 'docuvate-extension-'));
    entry = join(directory, 'index.js');
    writeFileSync(
      entry,
      'class TeamsModule {}\nclass QuotaModule {}\nmodule.exports = { TeamsModule, QuotaModule };\n'
    );
    emptyEntry = join(directory, 'empty.js');
    writeFileSync(emptyEntry, 'module.exports = {};\n');
    migrationsOnlyEntry = join(directory, 'migrations-only.js');
    writeFileSync(
      migrationsOnlyEntry,
      'class Notes20991231120000 {}\nclass NotesModule {}\nmodule.exports = { NotesModule, migrations: [Notes20991231120000] };\n'
    );
  });

  afterAll(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  const names = (env: NodeJS.ProcessEnv): string[] =>
    (ExtensionHostModule.register(env).imports ?? []).map((m) => ('name' in m ? m.name : ''));

  it('registers no imports when extension env is unset', () => {
    expect(names({})).toEqual([]);
  });

  it('loads every exported module from the entry', () => {
    expect(names({ DOCUVATE_EXTENSION_PATH: entry })).toEqual(['TeamsModule', 'QuotaModule']);
  });

  it('loads only the selected modules', () => {
    expect(
      names({ DOCUVATE_EXTENSION_PATH: entry, DOCUVATE_EXTENSION_MODULES: ' QuotaModule ' })
    ).toEqual(['QuotaModule']);
  });

  it.each([
    [{ DOCUVATE_EXTENSION_MODULES: 'TeamsModule' }, /DOCUVATE_EXTENSION_PATH is not/],
    [{ DOCUVATE_EXTENSION_PATH: 'relative/index.js' }, /absolute path/],
    [{ DOCUVATE_EXTENSION_PATH: '/does/not/exist.js' }, /Cannot find module/],
  ])('stops startup on misconfiguration %o', (env, message) => {
    expect(() => ExtensionHostModule.register(env)).toThrow(message);
  });

  it('stops startup when a selected module is missing', () => {
    for (const missing of ['BillingModule', 'toString']) {
      expect(() =>
        ExtensionHostModule.register({
          DOCUVATE_EXTENSION_PATH: entry,
          DOCUVATE_EXTENSION_MODULES: missing,
        })
      ).toThrow(missing);
    }
  });

  it('stops startup when the entry exports nothing', () => {
    expect(() => ExtensionHostModule.register({ DOCUVATE_EXTENSION_PATH: emptyEntry })).toThrow(
      /exports no modules/
    );
  });

  it('never treats the reserved migrations export as a module', () => {
    expect(names({ DOCUVATE_EXTENSION_PATH: migrationsOnlyEntry })).toEqual(['NotesModule']);
    expect(() =>
      ExtensionHostModule.register({
        DOCUVATE_EXTENSION_PATH: migrationsOnlyEntry,
        DOCUVATE_EXTENSION_MODULES: 'migrations',
      })
    ).toThrow(/Nest module named "migrations"/);
  });
});
