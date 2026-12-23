// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';

test.describe('question to try in the hero', () => {
  test('confirming puts the date and the reminder into the calendar', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Ja, stimmt' }).click();
    const card = page.locator('.lp-ask');
    await expect(card).toContainText('Mittwoch, 31. März 2027');
    await expect(card).toContainText('17. März');
    await expect(card.locator('.is-day')).toHaveText('31');
    await page.getByRole('button', { name: 'Noch einmal' }).click();
    await expect(page.getByRole('button', { name: 'Ja, stimmt' })).toBeVisible();
  });

  test('a correction counts, also when the reminder falls into the month before', async ({
    page,
  }) => {
    await page.goto('/en');
    await page.getByRole('button', { name: 'Change', exact: true }).click();
    await expect(page.locator('#demo-date')).toBeFocused();
    await page.locator('#demo-date').fill('2028-03-05');
    await page.getByRole('button', { name: 'Save' }).click();
    const card = page.locator('.lp-ask');
    await expect(card).toContainText('Sunday, 5 March 2028');
    await expect(card).toContainText('20 February');
    await expect(card).toContainText('Your correction counts');
  });

  test('the question never covers the marked date', async ({ page }) => {
    for (const width of [390, 800, 1024, 1180, 1200, 1360, 1720]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const mark = await page.locator('.lp-paper mark').boundingBox();
      const ask = await page.locator('.lp-ask').boundingBox();
      if (!mark || !ask) throw new Error('missing');
      const apart = mark.x + mark.width <= ask.x || mark.y + mark.height <= ask.y;
      expect(apart, `width ${width}`).toBe(true);
    }
  });
});
