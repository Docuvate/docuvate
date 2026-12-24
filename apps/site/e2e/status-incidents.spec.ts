// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';

const failed = 'Die Liste der Störungen konnte nicht geladen werden.';
const incident = {
  title: 'Störung: Web-App',
  html_url: 'https://github.com/Docuvate/docuvate.github.io/issues/1',
  created_at: '2026-01-01T10:00:00Z',
  closed_at: null,
};

for (const [name, list, repo, expected] of [
  ['rate limit', { status: 403, json: {} }, { json: { has_issues: true } }, failed],
  ['issues turned off', { json: [] }, { json: { has_issues: false } }, failed],
  ['repository lookup fails', { json: [] }, { status: 403, json: {} }, failed],
  ['no incidents', { json: [] }, { json: { has_issues: true } }, 'Keine Störungen erfasst.'],
  ['open incident', { json: [incident] }, { json: { has_issues: true } }, 'Störung: Web-App'],
] as const) {
  test(`status page incident list: ${name}`, async ({ page }) => {
    await page.route('https://raw.githubusercontent.com/**', (route) => route.abort());
    await page.route('https://api.github.com/**', (route) =>
      route.fulfill(route.request().url().includes('/issues?') ? list : repo)
    );
    await page.goto('/status/');
    await expect(page.locator('#incidents')).toContainText(expected);
    if (expected === failed)
      await expect(page.locator('#incidents')).not.toContainText('Keine Störungen');
  });
}
