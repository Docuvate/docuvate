// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test, type Page } from '@playwright/test';

const frame = (page: Page) => page.frameLocator('iframe.docs-design-frame');

test.describe('design pages', () => {
  test('are the third area of the docs, in the navigation of the site', async ({ page }) => {
    await page.goto('/docs');
    await page.locator('.docs-areas a', { hasText: 'Design' }).click();
    await expect(page).toHaveURL(/\/docs\/design\/?$/);
    await expect(page.locator('.docs-areas a[aria-current]')).toHaveText('Design');
    await page.locator('.docs-sidebar a', { hasText: 'Schaltfläche' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Schaltfläche');
    await expect(frame(page).getByRole('button', { name: 'Speichern' }).first()).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Designsystem');
  });

  test('follow the language of the site, examples included', async ({ page }) => {
    await page.goto('/docs/design/button');
    await expect(frame(page).getByRole('heading', { name: 'Eigenschaften' })).toBeVisible();
    await page.goto('/en/docs/design/button');
    await expect(frame(page).getByRole('heading', { name: 'Properties' })).toBeVisible();
    await expect(frame(page).getByRole('button', { name: 'Save' }).first()).toBeVisible();
    await expect(frame(page).getByText('Speichern')).toHaveCount(0);
  });

  test('follow the theme and the background of the site', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/docs/design/button');
    const html = frame(page).locator('html');
    const background = (selector: ReturnType<Page['locator']>) =>
      selector.evaluate((el) => getComputedStyle(el).backgroundColor);
    await expect(html).toHaveAttribute('data-docuvate-theme', 'dark');
    const dark = await background(html);
    expect(dark).toBe(await background(page.locator('body')));
    await page.locator('.site-header .theme-toggle, .site-header .icon-btn').first().click();
    await expect(html).toHaveAttribute('data-docuvate-theme', 'light');
    expect(await background(html)).toBe(await background(page.locator('body')));
    expect(await background(html)).not.toBe(dark);
  });

  test('change an example through its properties', async ({ page }) => {
    await page.goto('/docs/design/button');
    await frame(page).getByRole('textbox', { name: 'label' }).fill('Ablegen');
    await expect(frame(page).getByRole('button', { name: 'Ablegen' })).toBeVisible();
  });

  test('load the examples from this site only', async ({ page, baseURL }) => {
    const foreign: string[] = [];
    page.on('request', (request) => {
      const url = request.url();
      const inFrame = request.frame() !== page.mainFrame();
      if (inFrame && /^https?:/.test(url) && !url.startsWith(baseURL ?? '')) foreign.push(url);
    });
    await page.goto('/docs/design/dialog');
    const inner = frame(page).locator('.doc-canvas iframe').first().contentFrame();
    await expect(inner.getByRole('dialog')).toBeVisible();
    expect(foreign).toEqual([]);
  });

  test('do not scroll inside the frame', async ({ page }) => {
    await page.goto('/docs/design/field');
    await expect(page.locator('iframe.docs-design-frame')).toHaveAttribute('data-ready', 'true');
    await expect
      .poll(() =>
        frame(page)
          .locator('html')
          .evaluate((el) => el.scrollHeight - el.clientHeight)
      )
      .toBeLessThanOrEqual(0);
  });

  for (const slug of ['field', 'dialog', 'menu'])
    test(`stay at the top while the examples load: ${slug}`, async ({ page }) => {
      await page.goto(`/docs/design/${slug}`);
      await expect(page.locator('iframe.docs-design-frame')).toHaveAttribute('data-ready', 'true');
      const inner = frame(page).locator('.doc-canvas iframe').first();
      if (slug === 'field') await expect(frame(page).getByLabel('Name des Ordners')).toBeVisible();
      else
        await expect(
          inner.contentFrame().getByRole(slug === 'menu' ? 'menu' : 'dialog')
        ).toBeVisible();
      // The focus moves shortly after the example is there.
      await page.waitForTimeout(500);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });
});
