// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';

test('prices, terms and the processing agreement are in the footer; nothing is sold yet', async ({
  page,
}) => {
  for (const [link, heading] of [
    ['Preise', 'Ein Preis für alle im Arbeitsbereich'],
    ['AGB', 'Allgemeine Geschäftsbedingungen'],
    ['Auftragsverarbeitung', 'Vertrag zur Auftragsverarbeitung'],
  ] as const) {
    await page.goto('/');
    await page.locator('footer').getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  }
  await page.goto('/');
  await expect(
    page.locator('footer').getByRole('link', { name: /kündigen|widerrufen|Widerruf/ })
  ).toHaveCount(0);
});

test('only the free plan leads into the app, the others to the waitlist', async ({ page }) => {
  await page.goto('/preise');
  const links = page.locator('.price-card a');
  await expect(links.nth(0)).toHaveAttribute('href', 'https://app.docuvate.de/register');
  await expect(links.nth(1)).toHaveAttribute('href', '/#beta');
  await expect(links.nth(2)).toHaveAttribute('href', '/#beta');
});

test('the help button sends a message without leaving the page', async ({ page }) => {
  const sent: unknown[] = [];
  await page.route('**/api/v1/public/feedback', (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ status: 202, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('/preise');
  await page.getByRole('button', { name: /Hilfe/ }).click();
  const panel = page.locator('.help-panel');
  await panel.getByRole('textbox').first().fill('Wie lade ich Belege hoch?');
  await panel.locator('input[type="email"]').fill('kunde@example.com');
  await panel.getByRole('button', { name: /senden/i }).click();
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toMatchObject({ kind: 'question', email: 'kunde@example.com', page: '/preise' });
});
