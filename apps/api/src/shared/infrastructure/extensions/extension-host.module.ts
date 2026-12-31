// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { type DynamicModule, Global, Module, type Type } from '@nestjs/common';

import { AccountDeletionHooks } from './account-deletion-hooks.js';
import { AutomationExtensionHooks } from './automation-extension-hooks.js';
import { DeletionExtensionHooks } from './deletion-extension-hooks.js';
import {
  EXTENSION_MODULES_VARIABLE,
  EXTENSION_PATH_VARIABLE,
  loadExtensionEntry,
  RESERVED_EXTENSION_EXPORTS,
} from './extension-entry.js';
import { IntakeExtensionHooks } from './intake-extension-hooks.js';

type ExtensionModule = Type | DynamicModule;

/**
 * Optional Nest modules from a separately built package.
 *
 * DOCUVATE_EXTENSION_PATH is the absolute path of a CommonJS entry file (or a directory
 * with an index.js or package.json) that exports Nest module classes or dynamic modules
 * by name. DOCUVATE_EXTENSION_MODULES optionally selects a comma-separated subset;
 * without it every export is loaded except the reserved names in extension-entry.ts
 * (for example `migrations`). Community Edition ships with both unset.
 *
 * The entry must resolve `@nestjs/*` to the same installation as the API, otherwise
 * dependency injection sees two frameworks. Any configuration error stops startup, so
 * an instance never runs silently without an expected extension.
 */
@Global()
@Module({
  providers: [AccountDeletionHooks, AutomationExtensionHooks, DeletionExtensionHooks, IntakeExtensionHooks],
  exports: [AccountDeletionHooks, AutomationExtensionHooks, DeletionExtensionHooks, IntakeExtensionHooks],
})
// Nest dynamic module host; static register() only.
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class ExtensionHostModule {
  static register(env: NodeJS.ProcessEnv = process.env): DynamicModule {
    return { module: ExtensionHostModule, imports: loadExtensionModules(env) };
  }
}

function loadExtensionModules(env: NodeJS.ProcessEnv): ExtensionModule[] {
  const selected = (env[EXTENSION_MODULES_VARIABLE] ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);

  const entry = loadExtensionEntry(env);
  if (!entry) {
    if (selected.length > 0) {
      throw new Error(
        `${EXTENSION_MODULES_VARIABLE} is set but ${EXTENSION_PATH_VARIABLE} is not.`
      );
    }
    return [];
  }
  if (entry.exports.size === 0) {
    throw new Error(`Extension at "${entry.path}" exports no modules.`);
  }

  const names =
    selected.length > 0
      ? selected
      : [...entry.exports.keys()].filter((name) => !RESERVED_EXTENSION_EXPORTS.has(name));

  return names.map((name) => {
    const candidate = RESERVED_EXTENSION_EXPORTS.has(name) ? undefined : entry.exports.get(name);
    if (!isExtensionModule(candidate)) {
      throw new Error(
        `Extension at "${entry.path}" does not export a Nest module named "${name}".`
      );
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
