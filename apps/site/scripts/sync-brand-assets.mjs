/**
 * Copy committed brand files from docs/assets/logo into apps/site/public (single source of truth).
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const siteRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = join(siteRoot, '../..');
const brandSrc = join(repoRoot, 'docs', 'assets', 'logo');
const publicRoot = join(siteRoot, 'public');
const brandDest = join(publicRoot, 'brand');

mkdirSync(brandDest, { recursive: true });

const copies = [
  ['logo-light.svg', 'logo-light.svg'],
  ['logo-dark.svg', 'logo-dark.svg'],
  ['mark.svg', 'mark.svg'],
  ['logo-1024.png', 'logo-1024.png'],
];

for (const [from, to] of copies) {
  copyFileSync(join(brandSrc, from), join(brandDest, to));
}

const mark = readFileSync(join(brandSrc, 'mark.svg'), 'utf8');
writeFileSync(join(publicRoot, 'favicon.svg'), mark.replaceAll('currentColor', '#cb3a00'));
writeFileSync(join(publicRoot, 'favicon-dark.svg'), mark.replaceAll('currentColor', '#e96f49'));

/** Square icons with the mark only: a wordmark is unreadable at this size. */
const squareMark = mark
  .replaceAll('currentColor', '#cb3a00')
  .replace('viewBox="0 0 48 48"', 'viewBox="-10 -9 68 64" width="512" height="512"');
for (const [file, size] of [
  ['apple-touch-icon.png', 180],
  ['icon-96.png', 96],
  ['icon-512.png', 512],
]) {
  await sharp(Buffer.from(squareMark))
    .resize(size, size)
    .flatten({ background: '#f6f1e9' })
    .png()
    .toFile(join(publicRoot, file));
}

console.log('Synced brand assets from docs/assets/logo → public/');
