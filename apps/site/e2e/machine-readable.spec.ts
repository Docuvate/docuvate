// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';

test('footer files for AI assistants exist and link to real pages', async ({ page, request }) => {
  await page.goto('/');
  const row = page.locator('nav[aria-labelledby="footer-assistants"] a');
  await expect(row).toHaveCount(5);
  for (const href of await row.evaluateAll((all) => all.map((a) => a.getAttribute('href')))) {
    expect((await request.get(href ?? '')).status(), href ?? '').toBe(200);
  }

  const llms = await (await request.get('/llms.txt')).text();
  const own = [...llms.matchAll(/\]\(https:\/\/docuvate\.de(\/[^)]*)\)/g)].map((m) => m[1] ?? '');
  expect(own.length).toBeGreaterThan(20);
  for (const path of own) expect((await request.get(path)).status(), path).toBe(200);

  const full = await (await request.get('/llms-full.txt')).text();
  expect(full).toContain('/api/v1/mcp');
  expect(full).not.toMatch(/<\/?(p|div|span|a)\b|@@CODE|undefined/);
});

test('home pages carry structured data', async ({ page }) => {
  for (const path of ['/', '/en/']) {
    await page.goto(path);
    const json = await page.locator('script[type="application/ld+json"]').textContent();
    const types = JSON.parse(json ?? '{}')['@graph'].map((x: { '@type': string }) => x['@type']);
    expect(types).toEqual(['Organization', 'SoftwareApplication']);
  }
});

test('text and data mining is allowed, machine-readably', async ({ request }) => {
  const policy = await (await request.get('/.well-known/tdmrep.json')).json();
  expect(policy).toEqual([{ location: '/', 'tdm-reservation': 0 }]);
  expect(await (await request.get('/robots.txt')).text()).toContain('text and data mining');
});
