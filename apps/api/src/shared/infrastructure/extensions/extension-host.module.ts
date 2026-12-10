// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createRequire } from 'node:module';
import { isAbsolute } from 'node:path';

import { type DynamicModule, Module, type Type } from '@nestjs/common';

type ExtensionModule = Type | DynamicModule;

const PATH_VARIABLE = 'DOCUVATE_EXTENSION_PATH';
const MODULES_VARIABLE = 'DOCUVATE_EXTENSION_MODULES';

/**
 * Optional Nest modules from a separately built package.
 *
 * DOCUVATE_EXTENSION_PATH is the absolute path of a CommonJS entry file (or a directory
 * with an index.js or package.json) that exports Nest module classes or dynamic modules
 * by name. DOCUVATE_EXTENSION_MODULES optionally selects a comma-separated subset;
 * without it every export is loaded. Community Edition ships with both unset.
 *
 * The entry must resolve `@nestjs/*` to the same installation as the API, otherwise
 * dependency injection sees two frameworks. Any configuration error stops startup, so
 * an instance never runs silently without an expected extension.
 */
@Module({})
// Nest dynamic module host; static register() only.
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class ExtensionHostModule {
  static register(env: NodeJS.ProcessEnv = process.env): DynamicModule {
    return { module: ExtensionHostModule, imports: loadExtensionModules(env) };
  }
}

function loadExtensionModules(env: NodeJS.ProcessEnv): ExtensionModule[] {
  const entry = env[PATH_VARIABLE]?.trim();
  const selected = (env[MODULES_VARIABLE] ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);

  if (!entry) {
    if (selected.length > 0) {
      throw new Error(`${MODULES_VARIABLE} is set but ${PATH_VARIABLE} is not.`);
    }
    return [];
  }
  if (!isAbsolute(entry)) {
    throw new Error(`${PATH_VARIABLE} must be an absolute path, got "${entry}".`);
  }

  const loaded: unknown = createRequire(entry)(entry);
  const exported = new Map<string, unknown>(
    typeof loaded === 'object' && loaded !== null ? Object.entries(loaded) : []
  );
  const names = selected.length > 0 ? selected : [...exported.keys()];
  if (names.length === 0) {
    throw new Error(`Extension at "${entry}" exports no modules.`);
  }

  return names.map((name) => {
    const candidate = exported.get(name);
    if (!isExtensionModule(candidate)) {
      throw new Error(`Extension at "${entry}" does not export a Nest module named "${name}".`);
    }
    return candidate;
  });
}

function isExtensionModule(value: unknown): value is ExtensionModule {
  if (typeof value === 'function') {
    return true;
  }
  return typeof value === 'object' && value !== null && 'module' in value;
}
