// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';

const SITE = 'https://docuvate.de';

test('every page in the sitemap has its own description and preview picture', async ({
  request,
}) => {
  test.setTimeout(120_000);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const paths = [...sitemap.matchAll(/<loc>https:\/\/docuvate\.de(\/[^<]*)<\/loc>/g)].map(
    (m) => m[1] ?? ''
  );
  expect(paths.length).toBeGreaterThan(150);
  const pictures = new Set<string>();
  for (const path of paths) {
    // GitHub Pages redirects addresses without the slash.
    expect(path).toMatch(/\/$/);
    const html = await (await request.get(path)).text();
    expect(html.match(/name="description"/g), path).toHaveLength(1);
    expect(html.match(/property="og:image"/g), path).toHaveLength(1);
    expect(html, path).toContain(`<link rel="canonical" href="${SITE}${path}" />`);
    const picture = /property="og:image" content="https:\/\/docuvate\.de([^"]+)"/.exec(html)?.[1];
    expect(picture, path).toBeTruthy();
    pictures.add(picture ?? '');
    const res = await request.get(picture ?? '');
    expect(res.headers()['content-type'], path).toBe('image/jpeg');
    expect((await res.body()).length, path).toBeLessThan(300 * 1024);
  }
  expect(pictures.size).toBe(paths.length);
});

test('the title follows navigation inside the site', async ({ page }) => {
  await page.goto('/marktplatz/');
  await expect(page).toHaveTitle('Marktplatz: Schemas und Label-Sets | Docuvate');
  await page.locator('a[href="/schemas/vertrag"]').first().click();
  await expect(page).toHaveTitle(/^Vertrag: Schema mit \d+ Feldern \| Docuvate$/);
});
