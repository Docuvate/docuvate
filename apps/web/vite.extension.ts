// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { existsSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const webRoot = dirname(fileURLToPath(import.meta.url));

/** Default module for `@docuvate/web-extension`: contributes nothing. */
export const NO_WEB_EXTENSION = resolve(webRoot, 'src/extensions/none.ts');

/**
 * Entry file of the web extension built into this bundle.
 * DOCUVATE_WEB_EXTENSION is an absolute path to a module that default-exports a
 * WebExtension (see src/extensions/types.ts). Unset in Community Edition builds.
 */
export function resolveWebExtensionEntry(env: NodeJS.ProcessEnv = process.env): string {
  const entry = env.DOCUVATE_WEB_EXTENSION?.trim();
  if (!entry) {
    return NO_WEB_EXTENSION;
  }
  if (!isAbsolute(entry)) {
    throw new Error(`DOCUVATE_WEB_EXTENSION must be an absolute path, got "${entry}".`);
  }
  if (!existsSync(entry)) {
    throw new Error(`DOCUVATE_WEB_EXTENSION points to a missing file: ${entry}`);
  }
  return entry;
}

/**
 * Packages that must exist once in the bundle. An extension outside this workspace folder
 * resolves its own node_modules first, and a second React or router breaks hooks and context.
 */
export const SHARED_WEB_PACKAGES = [
  'react',
  'react-dom',
  'react-router-dom',
  'react-i18next',
  'i18next',
  '@tanstack/react-query',
];
