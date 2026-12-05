// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, type Page, test } from '@playwright/test';

import { chooseTableFamily } from './chooseTableFamily';
import { installStructuringMocks, LAYOUT_DOCUMENT_ID } from './structuringMocks';

async function openTools(page: Page) {
  await page.goto(`/documents/${LAYOUT_DOCUMENT_ID}`);
  await page.getByTestId('layout-panel-tab-tables').click();
  await expect(page.getByTestId('table-pdf-overlay')).toBeVisible();
  await expect(page.getByTestId('table-context-ribbon')).toBeVisible();
  const tools = page.getByTestId('app-ribbon-context').getByTestId('table-structure-tools');
  await expect(tools).toBeVisible();
  await tools.getByTestId('table-tools-more').click();
  const more = page.getByTestId('table-tools-more-panel');
  await expect(more).toBeVisible();
  return { tools, more };
}

test.describe('table structure tools', () => {
  test('a financial layout sets results footer, merged labels and accounting lines in one correction', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const log = await installStructuringMocks(page);
    const { tools, more } = await openTools(page);
    await chooseTableFamily(more, /Finanzlayout/);
    await more
      .getByRole('group', { name: 'Ergebniszeilen' })
      .getByRole('button', { name: /Mehr$/ })
      .click();
    await expect(more.getByRole('spinbutton', { name: 'Ergebniszeilen' })).toHaveValue('3');
    await tools.getByRole('button', { name: 'Übernehmen' }).click();

    await expect.poll(() => log.tableCorrections.length).toBe(1);
    expect(log.tableCorrections[0]).toMatchObject({
      op: 'set_headers',
      tableType: 'line_items',
      headerRows: 1,
      footerRows: 3,
      headerCols: 0,
      trailingHeaderCols: 0,
      merges: [
        { row0: 4, col0: 0, rowSpan: 1, colSpan: 4 },
        { row0: 5, col0: 0, rowSpan: 1, colSpan: 4 },
        { row0: 6, col0: 0, rowSpan: 1, colSpan: 4 },
      ],
    });
    await expect(tools.getByRole('button', { name: 'Übernehmen' })).toHaveCount(0);
    await expect(page.getByText('Tabellenlayout übernommen')).toBeVisible();
    await expect(page.getByTestId('table-pdf-overlay')).toBeVisible();
  });

  test('index position, borderless ruling and zebra rows compose independently', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const log = await installStructuringMocks(page);
    const { tools, more } = await openTools(page);
    await chooseTableFamily(more, /Matrix/);
    await more.getByRole('combobox', { name: 'Indexspalte' }).selectOption('both');
    await more.getByRole('combobox', { name: 'Linien' }).selectOption('none');
    await more.getByRole('checkbox', { name: 'Zebrastreifen' }).check();
    await tools.getByRole('button', { name: 'Übernehmen' }).click();

    await expect.poll(() => log.tableCorrections.length).toBe(1);
    expect(log.tableCorrections[0]).toMatchObject({
      headerCols: 1,
      trailingHeaderCols: 1,
      banded: true,
    });
    await expect(page.getByTestId('table-pdf-overlay')).toBeVisible();
  });

  test('cells selected on the PDF can be merged from the ribbon', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const log = await installStructuringMocks(page);
    const { tools, more } = await openTools(page);
    const overlay = page.getByTestId('table-pdf-overlay');
    await overlay.locator('.table-pdf-cell').nth(6).click();
    await overlay
      .locator('.table-pdf-cell')
      .nth(7)
      .click({ modifiers: ['Shift'] });
    await more.getByRole('button', { name: 'Zellen verbinden' }).click();
    await tools.getByRole('button', { name: 'Übernehmen' }).click();
    await expect.poll(() => log.tableCorrections.length).toBe(1);
    expect(log.tableCorrections[0].merges?.length ?? 0).toBeGreaterThan(0);
  });
});
