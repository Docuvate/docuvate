#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Emit the .d.ts files behind `@docuvate/api/extension` into dist/.
 *
 * Declaration emit covers the whole program, and a few internal files (for example the
 * inferred better-auth instance type) cannot be described portably. Those files are not
 * part of the extension surface, so only diagnostics in files that the surface's
 * declarations actually reach fail the build.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

const apiRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = join(apiRoot, 'src');
const distRoot = join(apiRoot, 'dist');
const entry = join(distRoot, 'extension/index.d.ts');

const configPath = join(apiRoot, 'tsconfig.extension.json');
const config = ts.getParsedCommandLineOfConfigFile(
  configPath,
  {},
  {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: (d) => {
      throw new Error(ts.flattenDiagnosticMessageText(d.messageText, '\n'));
    },
  }
);
const program = ts.createProgram(config.fileNames, config.options);
const emit = program.emit();
const diagnostics = [...ts.getPreEmitDiagnostics(program), ...emit.diagnostics];

/** Relative .d.ts files reachable from the surface entry. */
function reachableDeclarations() {
  const seen = new Set();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file) || !existsSync(file)) {
      continue;
    }
    seen.add(file);
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      queue.push(resolve(dirname(file), match[1].replace(/\.js$/, '.d.ts')));
    }
  }
  return seen;
}

const surfaceSources = new Set(
  [...reachableDeclarations()].map((file) =>
    join(srcRoot, relative(distRoot, file).replace(/\.d\.ts$/, '.ts'))
  )
);

const blocking = diagnostics.filter((d) => !d.file || surfaceSources.has(resolve(d.file.fileName)));

if (!existsSync(entry)) {
  console.error('extension types: dist/extension/index.d.ts was not emitted');
  process.exit(1);
}
if (blocking.length > 0) {
  const host = {
    getCanonicalFileName: (f) => f,
    getCurrentDirectory: () => apiRoot,
    getNewLine: () => '\n',
  };
  console.error(ts.formatDiagnosticsWithColorAndContext(blocking, host));
  process.exit(1);
}
console.log(`extension types: ${String(surfaceSources.size)} declaration files reachable`);
