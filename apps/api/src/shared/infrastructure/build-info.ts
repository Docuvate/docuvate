// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

interface BuildInfo {
  version: string;
  /** Commit the image was built from; null when it was not built by the publish workflow. */
  revision: string | null;
}

function fromEnv(value: string | undefined): string | null {
  const text = value?.trim() ?? '';
  return text === '' ? null : text;
}

/** package.json is the same distance from src/ and dist/. */
function packageVersion(): string {
  const manifest: unknown = JSON.parse(
    readFileSync(join(__dirname, '../../../package.json'), 'utf8')
  );
  if (typeof manifest === 'object' && manifest && 'version' in manifest)
    return String(manifest.version);
  throw new Error('package.json of the API has no version');
}

/** What this instance runs. Release images carry their tag; everything else the package version. */
export function buildInfo(env: NodeJS.ProcessEnv = process.env): BuildInfo {
  return {
    version: fromEnv(env['DOCUVATE_VERSION'])?.replace(/^v(?=\d)/, '') ?? packageVersion(),
    revision: fromEnv(env['DOCUVATE_REVISION']),
  };
}
