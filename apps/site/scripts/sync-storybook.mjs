// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The design page (/docs/design) shows the built Storybook; Vite serves it from public/. */
import { cpSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const from = fileURLToPath(new URL('../../storybook/dist', import.meta.url));
const to = fileURLToPath(new URL('../public/storybook', import.meta.url));

rmSync(to, { recursive: true, force: true });
if (existsSync(from)) {
  cpSync(from, to, { recursive: true });
  console.log('Copied the Storybook to public/storybook');
} else {
  const message = 'No Storybook build. Run: pnpm --filter @docuvate/storybook build';
  // The dev server runs without it; only the design page stays empty.
  if (!process.argv.includes('--optional')) throw new Error(message);
  console.warn(message);
}
