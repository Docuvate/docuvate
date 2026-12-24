import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { highlight } from '@docuvate/storybook/highlight.js';

const siteRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const destDir = join(siteRoot, 'src', 'generated');

const snippets = JSON.parse(
  execSync('node --import tsx scripts/export-code-snippets.ts', {
    cwd: siteRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
);

const out = {};
for (const { lang, code } of snippets) out[code] ??= { lang, lines: await highlight(code, lang) };

mkdirSync(destDir, { recursive: true });
writeFileSync(join(destDir, 'code-highlights.json'), `${JSON.stringify(out)}\n`);
console.log('Wrote code-highlights.json with', Object.keys(out).length, 'entries');
