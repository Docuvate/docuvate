// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, type Page } from '@playwright/test';

/** Matches the web app's pane-tabs breakpoint (viewer and side panel share the screen below it). */
export const LAYOUT_PANE_TABS_MAX_WIDTH = 767;

/**
 * The area and text tools live on the Layout ribbon row.
 * Pages that still show those tools without the row skip this.
 */
export async function showLayoutSelectionTools(page: Page): Promise<void> {
  const layout = page.getByTestId('structuring-primary-layout');
  if ((await layout.count()) === 0) {
    return;
  }
  await layout.click();
  await expect(layout).toHaveAttribute('aria-pressed', 'true');
}

/** On small screens, switch the document workspace to the viewer or the fields panel; no-op on wide screens. */
export async function showLayoutPane(page: Page, pane: 'document' | 'panel'): Promise<void> {
  const width = page.viewportSize()?.width ?? Number.POSITIVE_INFINITY;
  if (width > LAYOUT_PANE_TABS_MAX_WIDTH) {
    return;
  }
  const tabs = page.locator('.layout-pane-tabs');
  await expect(tabs).toBeVisible({ timeout: 15_000 });
  await tabs
    .getByRole('radio', {
      name: pane === 'document' ? /^(Dokument|Document)$/ : /^(Felder|Fields)$/,
    })
    .click();
  await expect(page.locator('.layout-workspace')).toHaveAttribute('data-mobile-pane', pane);
}

/**
 * Show the field overview in the structure pane. On wide screens fields under review live in the
 * inspector; closing it brings the complete list (found and missing) back into the pane.
 */
export async function showFieldOverview(page: Page): Promise<void> {
  await showLayoutPane(page, 'panel');
  const tabs = page.locator('.layout-side-tabs');
  await expect(tabs).toBeVisible({ timeout: 60_000 });
  const overview = tabs.getByRole('tab', { name: /Übersicht|Overview/i });
  if ((await overview.count()) === 0) {
    await page.getByRole('button', { name: /^(Inspektor schließen|Close inspector)$/ }).click();
    await expect(overview).toBeVisible();
  }
  await overview.evaluate((tab) => {
    tab.scrollIntoView({ block: 'center', inline: 'nearest' });
  });
  await overview.click({ force: true });
}
