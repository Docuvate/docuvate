// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';
import { DOCS_GUIDES } from '../src/lib/docsGuides';

const LOCALES = [
  { locale: 'de', prefix: '' },
  { locale: 'en', prefix: '/en' },
] as const;

const TECHNICAL = /\b(Docker|Kubernetes|PostgreSQL|MinIO|\.env|ONNX|CPU|OpenAPI|TypeORM)\b/;

test.describe('docs areas', () => {
  for (const { locale, prefix } of LOCALES) {
    test(`${locale}: each page sits in its own area and only lists pages of that area`, async ({
      page,
    }) => {
      for (const guide of DOCS_GUIDES) {
        await page.goto(`${prefix}${guide[locale]}`);
        const active = page.locator('.docs-areas a[aria-current]');
        await expect(active).toHaveCount(1);
        await expect(active).toHaveAttribute(
          'href',
          `${prefix}${guide.area === 'cloud' ? '/docs' : '/docs/self-hosting'}`
        );
        await expect(page.locator('.docs-sidebar a[aria-current="page"]')).toHaveCount(1);
        const listed = await page
          .locator('.docs-sidebar a')
          .evaluateAll((links) => links.map((a) => a.getAttribute('href')));
        for (const other of DOCS_GUIDES.filter((g) => g.area !== guide.area)) {
          expect(listed).not.toContain(`${prefix}${other[locale]}`);
        }
      }
    });

    test(`${locale}: pages for cloud customers stay free of technical terms`, async ({ page }) => {
      for (const path of [
        '/docs',
        ...DOCS_GUIDES.filter((g) => g.area === 'cloud').map((g) => g[locale]),
      ]) {
        await page.goto(`${prefix}${path}`);
        expect(await page.locator('.docs-article').innerText(), path).not.toMatch(TECHNICAL);
      }
    });

    test(`${locale}: every link inside the docs leads to an existing page and section`, async ({
      page,
    }) => {
      const targets = new Set<string>();
      for (const path of ['/docs', ...DOCS_GUIDES.map((g) => g[locale])]) {
        await page.goto(`${prefix}${path}`);
        const hrefs = await page
          .locator('.docs-article a[href^="/"]')
          .evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
        hrefs.forEach((href) => targets.add(href));
      }
      for (const href of targets) {
        await page.goto(href);
        await expect(page.locator('h1').first(), href).toBeVisible();
        const hash = href.split('#')[1];
        if (hash) await expect(page.locator(`[id="${hash}"]`), href).toHaveCount(1);
      }
    });
  }

  test('comparison sources on docuvate.de lead to an existing page and section', async ({
    page,
  }) => {
    const targets = new Set<string>();
    for (const root of ['/docs/vergleiche', '/en/docs/comparisons']) {
      for (const slug of ['paperless-ngx', 'papra', 'docspell', 'mayan-edms', 'docuware']) {
        await page.goto(`${root}/${slug}`);
        const hrefs = await page
          .locator('.compare-references a[href^="https://docuvate.de/"]')
          .evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
        expect(hrefs.length, `${root}/${slug}`).toBeGreaterThan(0);
        hrefs.forEach((href) => targets.add(href.replace('https://docuvate.de', '')));
      }
    }
    for (const href of targets) {
      await page.goto(href);
      await expect(page.locator('h1').first(), href).not.toHaveText('Diese Seite gibt es nicht');
      await expect(page).toHaveURL(new RegExp(`${href}$`));
      const hash = href.split('#')[1];
      if (hash) await expect(page.locator(`[id="${hash}"]`), href).toHaveCount(1);
    }
  });

  for (const [path, menu, title, cta, beta] of [
    [
      '/docs/vergleiche/docuware',
      'Alternative zu DocuWare',
      /^DocuWare-Alternative/,
      'Auf die Warteliste',
      '/#beta',
    ],
    [
      '/en/docs/comparisons/docuware',
      'Alternative to DocuWare',
      /^DocuWare alternative/,
      'Join the waitlist',
      '/en#beta',
    ],
  ] as const) {
    test(`${path} is in the menu, in one language and leads to the waitlist`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('.docs-sidebar a[aria-current="page"]')).toHaveText(menu);
      await expect(page.locator('.docs-compare-actions a').first()).toHaveText(cta);
      const german = /\b(nicht|und|oder|keine|mit)\b/;
      if (path.startsWith('/en')) {
        for (const text of await page.locator('main table, main li, main p').allInnerTexts())
          expect(text).not.toMatch(german);
      }
      await page.locator('.docs-compare-actions a').first().click();
      await expect(page).toHaveURL(new RegExp(`${beta}$`));
      await expect(page.locator('#beta')).toBeInViewport();
    });
  }

  test('old section links on the overview lead to the new pages', async ({ page }) => {
    await page.goto('/docs#quickstart');
    await expect(page).toHaveURL(/\/docs\/self-hosting#quickstart$/);
    await page.goto('/docs#self-hosting');
    await expect(page).toHaveURL(/\/docs\/konfiguration$/);
  });

  test('small screens can reach all pages of the area', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/docs/aufgaben');
    await page.locator('.docs-mobile-nav summary').click();
    await page.locator('.docs-mobile-nav a', { hasText: 'Daten nutzen' }).click();
    await expect(page.locator('h1')).toHaveText('Daten nutzen');
    await expect(page.locator('.docs-mobile-nav')).not.toHaveAttribute('open', '');
  });
});
