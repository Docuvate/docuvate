// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';

for (const [path, field, choice] of [
  ['/', 'Dokumente pro Monat', '50 bis 500'],
  ['/en/', 'Documents per month', '50 to 500'],
] as const) {
  test(`waitlist form at ${path} sends the choice of the dropdown`, async ({ page }) => {
    let sent: { volume?: string; locale?: string } = {};
    await page.route('**/public/waitlist', async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({
        status: 202,
        headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
      });
    });
    await page.goto(path);
    const form = page.locator('form.lp-wl');
    await form.getByRole('combobox', { name: field }).click();
    const option = page.getByRole('option', { name: choice });
    // The band is dark on the light page too, and so is its list.
    await expect(page.locator('.select-pop')).toHaveAttribute('data-docuvate-theme', 'dark');
    await option.click();
    await expect(form.getByRole('combobox', { name: field })).toContainText(choice);
    await form.locator('input[type="email"]').fill('someone@example.org');
    await form.locator('input[name="consent"]').check();
    await form.locator('button.btn-primary').click();
    await expect(page.locator('.lp-wl-ok')).toBeVisible();
    expect(sent).toMatchObject({ volume: '50to500', locale: path === '/' ? 'de' : 'en' });
  });
}
