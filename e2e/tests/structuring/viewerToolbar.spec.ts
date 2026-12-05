// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Zoom, rotate, and Original/OCR live in the ribbon Ansicht group. Page tools
 * live on the left tool rail, not as a permanent bar above the page.
 */
import { expect, test } from '@playwright/test';

import { installStructuringMocks, LAYOUT_DOCUMENT_ID } from './structuringMocks';

test('viewer: marking tools follow Layout, page view stays in one menu', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const log = await installStructuringMocks(page);
  await page.goto(`/documents/${LAYOUT_DOCUMENT_ID}`);
  const ansicht = page.getByTestId('layout-ansicht-ribbon');
  await expect(ansicht).toBeVisible();
  await page.getByTestId('structuring-primary-layout').click();
  const rail = page.getByTestId('document-tool-rail');
  await expect(rail.locator('[data-tool]')).toHaveCount(5);
  await expect(page.getByTestId('document-tool-rail-box')).toHaveAttribute('aria-pressed', 'true');

  await page.getByTestId('document-tool-rail-box').click();
  await expect(page.getByTestId('layout-viewer-stage')).toHaveAttribute(
    'data-selection-tool',
    'rect'
  );
  await page.getByTestId('document-tool-rail-text').click();
  await expect(page.getByTestId('layout-viewer-stage')).toHaveAttribute(
    'data-selection-tool',
    'text'
  );

  await ansicht.getByRole('button', { name: 'Ansicht: Original' }).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitemradio', { name: 'Original', exact: true })).toHaveAttribute(
    'aria-checked',
    'true'
  );
  await expect(
    menu.getByRole('menuitemradio', { name: 'Erkannter Text', exact: true })
  ).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByTestId('pdf-viewer-rotate-clockwise')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  expect(log.unmatched).toEqual([]);
});

for (const width of [390, 1024, 1280, 1440]) {
  test(`viewer: marking tools never clip their labels at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const log = await installStructuringMocks(page);
    await page.goto(`/documents/${LAYOUT_DOCUMENT_ID}`);
    await page.getByTestId('structuring-primary-layout').click();
    const rail = page.getByTestId('document-tool-rail');
    await expect(rail).toBeVisible();
    const clipped = await rail.evaluate((bar) => {
      const barBox = bar.getBoundingClientRect();
      const hits: string[] = [];
      for (const option of bar.querySelectorAll('[data-tool]')) {
        const box = option.getBoundingClientRect();
        if (box.right > barBox.right + 1 || box.bottom > barBox.bottom + 1) {
          hits.push(option.getAttribute('data-tool') ?? 'tool');
        }
      }
      return hits;
    });
    expect(clipped).toEqual([]);
    expect(log.unmatched).toEqual([]);
  });
}
