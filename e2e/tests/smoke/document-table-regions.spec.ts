// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test, type Page } from '@playwright/test';

import { applyDocuvateLocale } from '../../helpers/docuvate-theme';
import {
  openLayoutDocumentPage,
  uploadLayoutTableDocument,
} from '../../helpers/layout-document-fixture';
import { showLayoutPane, showLayoutSelectionTools } from '../../helpers/layout-pane';
import {
  assertNoHorizontalOverflow,
  captureViewportScreenshot,
} from '../../helpers/overflow-check';
import { smokeFixtureStoragePath } from '../../helpers/smoke-fixture-auth';
import { findReadyLayoutDocument } from '../../helpers/wait-for-layout-ir';

const apiBase = process.env['E2E_API_URL'] ?? 'http://localhost:3001';
const webOrigin = process.env['E2E_WEB_URL'] ?? 'http://localhost:5173';

test.use({ storageState: smokeFixtureStoragePath() });

const VIEWPORTS = [
  { name: '360', width: 360, height: 800 },
  { name: '390', width: 390, height: 844 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1440', width: 1440, height: 900 },
] as const;

async function applyGermanLocale(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.localStorage.setItem('docuvate.locale', 'de');
  });
  await page.goto('/');
  await applyDocuvateLocale(page, 'de');
}

async function drawTableRectangle(page: Page): Promise<void> {
  const word = page
    .locator('.pdf-page-wrap .textLayer span')
    .filter({
      hasText: /Widget|Alex|Testmann|FIXTURE|Compose|Brutto|Position/i,
    })
    .first();
  if ((await word.count()) > 0) {
    await expect(word).toBeVisible({ timeout: 60_000 });
    const box = await word.boundingBox();
    expect(box).toBeTruthy();
    if (!box) {
      return;
    }
    await page.mouse.move(box.x + 2, box.y + 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width + 160, box.y + box.height + 48);
    await page.mouse.up();
    return;
  }
  const canvas = page.locator('.pdf-page-canvas').first();
  await expect(canvas).toBeVisible({ timeout: 180_000 });
  const box = await canvas.boundingBox();
  expect(box).toBeTruthy();
  if (!box) {
    return;
  }
  await page.mouse.move(box.x + box.width * 0.04, box.y + box.height * 0.12);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.28);
  await page.mouse.up();
}

async function waitForTableCorrectionSave(page: Page): Promise<void> {
  const refreshed = page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' &&
      new URL(response.url()).pathname.endsWith('/regions'),
    { timeout: 30_000 }
  );
  const saved = await page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      new URL(response.url()).pathname.endsWith('/table-corrections'),
    { timeout: 30_000 }
  );
  expect(saved.ok(), `table correction save failed status=${saved.status()}`).toBeTruthy();
  await refreshed;
}

test.describe('document table regions', () => {
  test.describe.configure({ mode: 'serial', timeout: 420_000, retries: 0 });

  let layoutDocId: string;
  let ownedLayoutDoc = false;

  test.beforeAll(async ({ request }) => {
    test.setTimeout(420_000);
    const existing = await findReadyLayoutDocument(request, apiBase, webOrigin);
    if (existing) {
      layoutDocId = existing;
    } else {
      layoutDocId = await uploadLayoutTableDocument(request, apiBase, webOrigin);
      ownedLayoutDoc = true;
    }
  });

  test.afterAll(async ({ request }) => {
    if (!layoutDocId || !ownedLayoutDoc) {
      return;
    }
    await request.delete(`${apiBase}/v1/documents/${layoutDocId}`, {
      headers: { origin: webOrigin },
    });
  });

  test('mark region as table, set headers, edit a cell at every required width', async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await applyGermanLocale(page);
    await openLayoutDocumentPage(page, layoutDocId);
    await expect(page.getByTestId('document-selection-layer')).toHaveAttribute(
      'data-token-count',
      /^(?!0$)\d+$/,
      { timeout: 60_000 }
    );
    await showLayoutSelectionTools(page);
    await page.getByRole('radio', { name: /^(Bereich|Area)/ }).click();
    await drawTableRectangle(page);
    const bar = page.getByTestId('field-context-bar');
    await expect(bar).toBeVisible({ timeout: 30_000 });
    await bar.getByRole('button', { name: /Als Tabelle markieren|Mark as table/i }).click();
    await expect(
      page.getByText(/Tabellenkorrektur gespeichert|Table correction saved/i)
    ).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByTestId('table-pdf-overlay')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('table-context-ribbon')).toBeVisible({ timeout: 30_000 });
    const tools = page.getByTestId('app-ribbon-context').getByTestId('table-structure-tools');
    await expect(tools).toBeVisible({ timeout: 30_000 });
    await tools.getByTestId('table-tools-more').click();
    const more = page.getByTestId('table-tools-more-panel');
    await expect(more).toBeVisible();
    // The detected header count may already be right, so step it away from whatever was inferred.
    const headerGroup = more.getByRole('group', { name: /Kopfzeilen|Header rows/i });
    const headerRows = headerGroup.getByRole('spinbutton');
    const detectedHeaderRows = await headerRows.inputValue();
    const moreHeaderRows = headerGroup.getByRole('button', { name: /(Mehr|More)$/ });
    await (
      (await moreHeaderRows.isEnabled())
        ? moreHeaderRows
        : headerGroup.getByRole('button', { name: /(Weniger|Fewer)$/ })
    ).click();
    await expect(headerRows).not.toHaveValue(detectedHeaderRows);
    await expect(tools.getByRole('button', { name: /^(Übernehmen|Apply)$/ })).toBeVisible();
    await page.getByTestId('table-pdf-overlay').locator('.table-pdf-cell').first().click();
    const cellInput = page.getByTestId('table-cell-ribbon-editor').locator('input');
    await cellInput.fill('Position');
    await Promise.all([waitForTableCorrectionSave(page), cellInput.blur()]);
    // The mark-as-table toast may still be on screen; the newest toast belongs to the cell save.
    await expect(
      page.getByText(/Tabellenkorrektur gespeichert|Table correction saved/i).last()
    ).toBeVisible({ timeout: 30_000 });
    await assertNoHorizontalOverflow(page);

    // Re-open Mehr if cell focus closed the popover; family menu lives there.
    if (!(await more.isVisible())) {
      await tools.getByTestId('table-tools-more').click();
    }
    await more.getByTestId('table-family-menu').click();
    await page.getByRole('option', { name: /Finanzlayout|Financial/i }).click();
    await Promise.all([
      waitForTableCorrectionSave(page),
      tools.getByRole('button', { name: /^(Übernehmen|Apply)$/ }).click(),
    ]);
    await expect(tools.getByRole('button', { name: /^(Übernehmen|Apply)$/ })).toHaveCount(0);

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await showLayoutPane(page, 'panel');
      await page.getByTestId('layout-panel-tab-tables').click({ force: true });
      await expect(page.getByTestId('table-pdf-overlay')).toBeVisible({ timeout: 15_000 });
      await expect(page.getByTestId('table-context-ribbon')).toBeVisible({ timeout: 15_000 });
      await expect(page.locator('[data-testid="table-correction-sheet"]')).toHaveCount(0);
      await captureViewportScreenshot(page, testInfo, `table-regions-${viewport.name}-light.png`);
      await assertNoHorizontalOverflow(page);
    }
  });
});
