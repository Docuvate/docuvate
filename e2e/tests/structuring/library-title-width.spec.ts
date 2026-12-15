// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';

import { installStructuringMocks } from './structuringMocks';

// Regression: at 1024 px the sidebar, folder pane and fixed columns left the title column 0 px wide.
for (const width of [1024, 1280, 1440]) {
  test(`library keeps document titles readable at ${String(width)} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await installStructuringMocks(page, { theme: 'dark' });
    await page.goto('/documents');
    const title = page.locator('td.library-col-title').first();
    await expect(title).toBeVisible();
    const box = await title.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(150);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
