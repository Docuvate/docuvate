// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createRequire } from 'node:module';
import { isAbsolute } from 'node:path';

export const EXTENSION_PATH_VARIABLE = 'DOCUVATE_EXTENSION_PATH';
export const EXTENSION_MODULES_VARIABLE = 'DOCUVATE_EXTENSION_MODULES';

/**
 * Export names with a fixed meaning. They are never treated as Nest modules.
 * `migrations`: TypeORM migration classes, applied after the core migrations.
 */
export const RESERVED_EXTENSION_EXPORTS: ReadonlySet<string> = new Set(['migrations']);

interface ExtensionEntry {
  /** Absolute path from DOCUVATE_EXTENSION_PATH. */
  readonly path: string;
  readonly exports: ReadonlyMap<string, unknown>;
}

/**
 * Load the extension entry named by DOCUVATE_EXTENSION_PATH, or undefined when unset.
 * Node caches the required module, so the API and the migrate job see the same exports.
 */
export function loadExtensionEntry(env: NodeJS.ProcessEnv): ExtensionEntry | undefined {
  const path = env[EXTENSION_PATH_VARIABLE]?.trim();
  if (!path) {
    return undefined;
  }
  if (!isAbsolute(path)) {
    throw new Error(`${EXTENSION_PATH_VARIABLE} must be an absolute path, got "${path}".`);
  }
  const loaded: unknown = createRequire(path)(path);
  return {
    path,
    exports: new Map<string, unknown>(
      typeof loaded === 'object' && loaded !== null ? Object.entries(loaded) : []
    ),
  };
}
