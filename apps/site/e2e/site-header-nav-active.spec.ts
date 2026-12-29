import { expect, test } from '@playwright/test';

async function initLocale(page: import('@playwright/test').Page, locale: 'de' | 'en') {
  await page.addInitScript((loc) => {
    localStorage.setItem('docuvate-site-theme', 'light');
    localStorage.setItem('docuvate-site-locale', loc);
    document.documentElement.setAttribute('data-docuvate-theme', 'light');
  }, locale);
}

test.describe('site header nav active state', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
  });

  test('DE docs overview highlights only Dokumentation', async ({ page }) => {
    await initLocale(page, 'de');
    await page.goto('/docs');
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveText('Dokumentation');
  });

  test('DE API page counts as documentation', async ({ page }) => {
    await initLocale(page, 'de');
    await page.goto('/docs/api');
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveText('Dokumentation');
  });

  test('DE comparison detail is not in the menu and counts as documentation', async ({ page }) => {
    await initLocale(page, 'de');
    await page.goto('/docs/vergleiche/papra');
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveText('Dokumentation');
  });

  test('EN SDKs page counts as documentation', async ({ page }) => {
    await initLocale(page, 'en');
    await page.goto('/en/docs/sdks');
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveText('Documentation');
  });

  test('the menu has four entries, the DocuWare comparison is in the footer', async ({ page }) => {
    await initLocale(page, 'de');
    await page.goto('/docs/vergleiche/docuware');
    await expect(page.locator('.site-nav a')).toHaveText([
      'Funktionen',
      'Marktplatz',
      'Self-Hosting',
      'Dokumentation',
    ]);
    await expect(page.locator('.site-footer a', { hasText: 'Vergleich' })).toHaveAttribute(
      'href',
      '/docs/vergleiche/docuware'
    );
  });

  for (const [root, method] of [
    ['/docs/vergleiche', 'methodik'],
    ['/en/docs/comparisons', 'methodology'],
  ] as const) {
    test(`${root}: the sidebar lists every comparison on every comparison page`, async ({
      page,
    }) => {
      const slugs = ['docuware', 'paperless-ngx', 'papra', 'docspell', 'mayan-edms', method];
      const paths = [root, ...slugs.map((slug) => `${root}/${slug}`)];
      for (const path of paths) {
        await page.goto(path);
        const links = page.locator(`.docs-sidebar a[href^="${root}"]`);
        expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(
          paths
        );
        const current = page.locator('.docs-sidebar a[aria-current="page"]');
        await expect(current).toHaveCount(1);
        await expect(current).toHaveAttribute('href', path);
      }
    });
  }

  for (const [path, label, cta] of [
    ['/funktionen', 'Funktionen', 'Auf die Warteliste'],
    ['/en/funktionen', 'Features', 'Join the waitlist'],
  ] as const) {
    test(`${path} is marked in the menu and all its links and pictures work`, async ({ page }) => {
      await initLocale(page, path.startsWith('/en') ? 'en' : 'de');
      await page.goto(path);
      await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveText(label);
      const main = page.locator('.features-page');
      await expect(main.locator('.btn.primary').first()).toHaveText(cta);
      const urls = await main.evaluate((el) => [
        ...[...el.querySelectorAll('a')].map((a) => a.href),
        ...[...el.querySelectorAll('img, source')].flatMap((i) =>
          (i.getAttribute('srcset') ?? '').split(',').map((s) => {
            return new URL(s.trim().split(' ')[0] ?? '', document.baseURI).href;
          })
        ),
      ]);
      for (const url of new Set(urls)) {
        const { origin, pathname, hash: anchor } = new URL(url);
        const hash = anchor.slice(1);
        // The preview server only finds a prerendered page with a slash at the end.
        const res = await page.request.get(origin + pathname + (hash ? '/' : ''));
        expect(res.status(), url).toBe(200);
        if (hash) expect(await res.text(), url).toContain(`id="${hash}"`);
      }
    });
  }

  test('EN trust page marks nothing in the menu and is in the footer', async ({ page }) => {
    await initLocale(page, 'en');
    await page.goto('/en/vertrauen');
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveCount(0);
    await expect(page.locator('.site-footer a', { hasText: 'Trust' })).toBeVisible();
  });

  for (const [path, label] of [
    ['/marktplatz', 'Marktplatz'],
    ['/schemas/eingangsrechnung', 'Marktplatz'],
    ['/docs/self-hosting', 'Self-Hosting'],
    ['/docs/konfiguration', 'Self-Hosting'],
  ] as const) {
    test(`${path} marks ${label} in the menu`, async ({ page }) => {
      await initLocale(page, 'de');
      await page.goto(path);
      await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveText(label);
    });
  }
});
