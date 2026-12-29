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

  test('the menu has one entry, the DocuWare comparison is in the footer', async ({ page }) => {
    await initLocale(page, 'de');
    await page.goto('/docs/vergleiche/docuware');
    await expect(page.locator('.site-nav a')).toHaveText(['Dokumentation']);
    await expect(page.locator('.site-footer a', { hasText: 'Vergleich' })).toHaveAttribute(
      'href',
      '/docs/vergleiche/docuware'
    );
    await expect(page.locator('.docs-sidebar')).toHaveCount(0);
  });

  test('EN trust page marks nothing in the menu and is in the footer', async ({ page }) => {
    await initLocale(page, 'en');
    await page.goto('/en/vertrauen');
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveCount(0);
    await expect(page.locator('.site-footer a', { hasText: 'Trust' })).toBeVisible();
  });

  test('the marketplace is in the footer and marks nothing in the menu', async ({ page }) => {
    await initLocale(page, 'de');
    await page.goto('/marktplatz');
    await expect(page.locator('.site-nav a[aria-current="page"]')).toHaveCount(0);
    await expect(page.locator('.site-footer a', { hasText: 'Marktplatz' })).toBeVisible();
  });
});
