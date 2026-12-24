// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';

/** What the open story or page shows, inside the frame of the Storybook inside the page. */
const preview = (page: import('@playwright/test').Page) =>
  page.frameLocator('.docs-design-frame').frameLocator('#storybook-preview-iframe');

test.describe('design page', () => {
  // Tall enough for the whole frame, so that its list does not need scrolling.
  test.use({ viewport: { width: 1280, height: 1100 } });

  test('is the third area of the docs and shows the Storybook without other servers', async ({
    page,
    baseURL,
  }) => {
    const foreign: string[] = [];
    page.on('request', (request) => {
      const url = request.url();
      const inStorybook = request.frame() !== page.mainFrame();
      if (inStorybook && /^https?:/.test(url) && !url.startsWith(baseURL ?? '')) foreign.push(url);
    });
    await page.goto('/docs');
    await page.locator('.docs-areas a', { hasText: 'Design' }).click();
    await expect(page).toHaveURL(/\/docs\/design/);
    await expect(page.locator('.docs-areas a[aria-current]')).toHaveText('Design');
    await expect(preview(page).getByRole('heading', { level: 1 })).toHaveText(
      'Docuvate design system'
    );
    expect(foreign).toEqual([]);
  });

  test('the address names the open story and brings it back', async ({ page }) => {
    await page.goto('/en/docs/design?path=/story/forms-button--primary');
    await expect(preview(page).getByRole('button', { name: 'Speichern' })).toBeVisible();
    await page.frameLocator('.docs-design-frame').locator('[id$="-forms-button--danger"]').click();
    await expect(preview(page).getByRole('button', { name: 'Löschen' })).toBeVisible();
    await expect(page).toHaveURL(/path=%2Fstory%2Fforms-button--danger/);
    await page.reload();
    await expect(preview(page).getByRole('button', { name: 'Löschen' })).toBeVisible();
  });

  test('the Storybook takes over the theme of the site', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/docs/design?path=/story/forms-button--primary');
    await expect(preview(page).locator('html')).toHaveAttribute('data-docuvate-theme', 'dark');
    await page.locator('.site-header .theme-toggle, .site-header .icon-btn').first().click();
    await expect(page.locator('html')).toHaveAttribute('data-docuvate-theme', 'light');
    await expect(preview(page).locator('html')).toHaveAttribute('data-docuvate-theme', 'light');
  });
});
