// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, type Page } from '@playwright/test';

/** Matches the web app's pane-tabs breakpoint (viewer and side panel share the screen below it). */
export const LAYOUT_PANE_TABS_MAX_WIDTH = 767;

/**
 * Arm page tools via the Home layout jump + left tool rail (box tool).
 * Pages that still show those tools without the row skip this.
 */
export async function showLayoutSelectionTools(page: Page): Promise<void> {
  const layout = page.getByTestId('structuring-primary-layout');
  if ((await layout.count()) === 0) {
    return;
  }
  await layout.click();
  await expect(layout).toHaveAttribute('aria-selected', 'true');
  const rail = page.getByTestId('document-tool-rail');
  if ((await rail.count()) > 0) {
    await expect(rail).toBeVisible();
  }
}

/** Prefer the left tool rail; fall back to legacy selection radios when present. */
export function pageToolLocator(page: Page, tool: 'select' | 'box' | 'text' | 'table' | 'pan') {
  const rail = page.getByTestId(`document-tool-rail-${tool}`);
  return rail;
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
