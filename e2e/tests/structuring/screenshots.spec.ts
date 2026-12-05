// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Review screenshots of the structuring screens (dashboard, library, viewer, review queue) in
 * desktop/mobile × light/dark, on synthetic mocks. Output: STRUCTURING_SHOT_DIR
 * (default e2e/test-results/structuring-shots).
 */
import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

import { chooseTableFamily } from './chooseTableFamily';
import { installStructuringMocks, LAYOUT_DOCUMENT_ID } from './structuringMocks';

const shotDir =
  process.env['STRUCTURING_SHOT_DIR'] ??
  path.join(process.cwd(), 'test-results', 'structuring-shots');

const ROUTES = [
  { slug: 'dashboard', path: '/' },
  { slug: 'library', path: '/documents' },
  { slug: 'viewer', path: '/documents/synthetic-doc-0001' },
  { slug: 'review', path: '/review' },
  { slug: 'editor', path: `/documents/${LAYOUT_DOCUMENT_ID}` },
] as const satisfies readonly { slug: string; path: string }[];

const VIEWPORTS = [
  { id: 'desktop', width: 1440, height: 900 },
  { id: 'mobile', width: 390, height: 844 },
] as const satisfies readonly { id: string; width: number; height: number }[];

test.beforeAll(() => {
  fs.mkdirSync(shotDir, { recursive: true });
});

for (const viewport of VIEWPORTS) {
  for (const theme of ['light', 'dark'] as const) {
    for (const route of ROUTES) {
      test(`screenshot ${route.slug} · ${viewport.id} · ${theme}`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        const log = await installStructuringMocks(page, { theme });
        await page.goto(route.path);
        await page.locator('[data-ux="page-title"]').first().waitFor({ state: 'visible' });
        await page.evaluate(async () => {
          await document.fonts.ready;
        });
        // PDF preview renders asynchronously; give it a beat so the viewer shot is not blank.
        await page.waitForTimeout(1_000);
        await page.screenshot({
          path: path.join(shotDir, `${route.slug}-${viewport.id}-${theme}.png`),
          fullPage: true,
        });
        expect(log.unmatched).toEqual([]);
      });
    }
  }
}

for (const theme of ['light', 'dark'] as const) {
  test(`screenshot table-layout · desktop · ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const log = await installStructuringMocks(page, { theme });
    await page.goto(`/documents/${LAYOUT_DOCUMENT_ID}`);
    await page.getByTestId('layout-panel-tab-tables').click();
    await expect(page.getByTestId('table-pdf-overlay')).toBeVisible();
    const tools = page.getByTestId('app-ribbon-context').getByTestId('table-structure-tools');
    await expect(tools).toBeVisible();
    await tools.getByTestId('table-tools-more').click();
    const more = page.getByTestId('table-tools-more-panel');
    await chooseTableFamily(more, /Finanzlayout/);
    const overlay = page.getByTestId('table-pdf-overlay');
    await overlay.locator('.table-pdf-cell').nth(0).click();
    await overlay
      .locator('.table-pdf-cell')
      .nth(1)
      .click({ modifiers: ['Shift'] });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await page.waitForTimeout(1_000);
    await page.screenshot({ path: path.join(shotDir, `table-layout-desktop-${theme}.png`) });
    await tools.getByRole('button', { name: 'Übernehmen' }).click();
    await expect(tools.getByRole('button', { name: 'Übernehmen' })).toHaveCount(0);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(shotDir, `table-structure-desktop-${theme}.png`) });
    expect(log.unmatched).toEqual([]);
  });
}

test('screenshot navigation drawer · mobile · light', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const log = await installStructuringMocks(page, { theme: 'light' });
  await page.goto('/documents');
  await page.locator('[data-ux="page-title"]').first().waitFor({ state: 'visible' });
  await page.locator('.topbar-menu-trigger').click();
  await expect(page.locator('.app-sidebar')).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(shotDir, 'nav-drawer-mobile-light.png') });
  await page.keyboard.press('Escape');
  await expect(page.locator('.app-sidebar')).toBeHidden();
  expect(log.unmatched).toEqual([]);
});

for (const width of [1024, 1280] as const) {
  const id = width === 1024 ? 'tablet' : 'laptop';
  test(`screenshot library · ${id} · light`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const log = await installStructuringMocks(page, { theme: 'light' });
    await page.goto('/documents');
    await page.locator('[data-ux="page-title"]').first().waitFor({ state: 'visible' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(shotDir, `library-${id}-light.png`), fullPage: true });
    expect(log.unmatched).toEqual([]);
  });
}

// The header and ribbon alone, across widths, to review the ribbon rules side by side.
for (const screen of [
  { slug: 'library', path: '/documents' },
  { slug: 'viewer', path: '/documents/synthetic-doc-0001' },
] as const) {
  for (const width of [1024, 1280, 1440, 1920] as const) {
    test(`screenshot ribbon · ${screen.slug} · ${String(width)}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      const log = await installStructuringMocks(page, { theme: 'light' });
      await page.goto(screen.path);
      await page.locator('.app-ribbon .ribbon-group').first().waitFor({ state: 'visible' });
      await page.waitForTimeout(400);
      await page
        .locator('.app-header')
        .screenshot({ path: path.join(shotDir, `ribbon-${screen.slug}-${String(width)}.png`) });
      expect(log.unmatched).toEqual([]);
    });
  }
}
