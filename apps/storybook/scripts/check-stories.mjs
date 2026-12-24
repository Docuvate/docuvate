// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Opens every story of the built Storybook in every theme, and once in English: it must draw, its interactions must pass,
 * and axe must find nothing. Run `build` first. */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

import AxeBuilder from '@axe-core/playwright';
import { themeCatalog } from '@docuvate/tokens';
import { chromium } from 'playwright';

import catalog from '../catalog.json' with { type: 'json' };

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
if (!existsSync(join(dist, 'index.json'))) throw new Error('No build found. Run the build first.');

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
};
const server = createServer((req, res) => {
  const file = join(dist, normalize(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(dist) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
  createReadStream(file).pipe(res);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}`;

const { entries } = JSON.parse(readFileSync(join(dist, 'index.json'), 'utf8'));
const jobs = Object.values(entries).flatMap((entry) =>
  entry.type === 'story'
    ? [
        ...themeCatalog.map((theme) => ({ id: entry.id, view: 'story', theme, locale: 'de' })),
        { id: entry.id, view: 'story', theme: themeCatalog[0], locale: 'en' },
      ]
    : ['de', 'en'].map((locale) => ({
        id: entry.id,
        view: 'docs',
        theme: themeCatalog[0],
        locale,
      }))
);
const total = jobs.length;
const failures = [];

// The website builds its navigation from the catalogue.
const listed = catalog.flatMap((group) => group.pages.map((page) => `${page.id}--docs`)).sort();
const built = Object.values(entries)
  .filter((entry) => entry.type === 'docs')
  .map((entry) => entry.id)
  .sort();
if (listed.join() !== built.join())
  failures.push(`catalog.json lists other pages than the Storybook:\n    ${listed}\n    ${built}`);

/** Collects how a story ended, from before its first script runs. */
const listen = () => {
  window.storyEnd = new Promise((resolve) => {
    let channel;
    Object.defineProperty(window, '__STORYBOOK_ADDONS_CHANNEL__', {
      configurable: true,
      get: () => channel,
      set(value) {
        channel = value;
        const fail = (e) => resolve(e?.message ?? e?.description ?? 'failed');
        for (const event of [
          'storyThrewException',
          'storyErrored',
          'storyMissing',
          'playFunctionThrewException',
          'unhandledErrorsWhilePlaying',
        ])
          channel.on(event, fail);
        channel.on('storyFinished', () => resolve(null));
        channel.on('docsRendered', () => resolve(null));
      },
    });
  });
};

async function check(context, { id, view, theme, locale }) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  try {
    await page.goto(
      `${base}/iframe.html?id=${id}&viewMode=${view}&globals=theme:${theme.id};locale:${locale}`
    );
    const failed = await page.evaluate(() =>
      Promise.race([window.storyEnd, new Promise((r) => setTimeout(r, 20_000, 'timeout'))])
    );
    if (failed) errors.push(failed);
    if (view === 'docs') {
      await page.waitForFunction(
        (lang) => document.querySelector('.doc h1') && document.documentElement.lang === lang,
        locale,
        { timeout: 5000 }
      );
    } else {
      const shown = await page.evaluate(() => document.documentElement.dataset.docuvateTheme);
      if (shown !== theme.id) errors.push(`theme is ${shown}`);
      const { violations } = await new AxeBuilder({ page })
        // Rules for whole pages; a story is only a part of one.
        .disableRules(['landmark-one-main', 'page-has-heading-one', 'region'])
        .analyze();
      for (const v of violations)
        for (const n of v.nodes.slice(0, 3))
          errors.push(`${v.id}: ${n.target.join(' ')}, ${n.any[0]?.message ?? v.help}`);
    }
  } catch (e) {
    errors.push(e.message);
  }
  if (errors.length) failures.push(`${id} (${theme.id}, ${locale})\n    ${errors.join('\n    ')}`);
  await page.close();
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const context = await browser.newContext({ locale: 'de-DE', reducedMotion: 'reduce' });
await context.addInitScript(listen);
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await check(context, job);
  })
);
await browser.close();
server.close();

if (failures.length) {
  console.error(`${failures.length} of ${total} failed:\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log(`${total} views OK in ${themeCatalog.length} themes and 2 languages`);
