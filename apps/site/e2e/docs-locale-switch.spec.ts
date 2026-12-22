// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';

const PAIRS: [string, string][] = [
  ['/docs/benutzen', '/en/docs/using-docuvate'],
  ['/docs/umstieg-von-paperless', '/en/docs/moving-from-paperless'],
  ['/docs/ausblick', '/en/docs/outlook'],
  ['/docs/architektur', '/en/docs/architecture'],
  ['/docs/service-schluessel', '/en/docs/service-api-keys'],
  ['/docs/backup-und-upgrade', '/en/docs/backup-and-upgrade'],
  ['/docs/modelle', '/en/docs/models'],
  ['/docs/vergleiche/paperless-ngx', '/en/docs/comparisons/paperless-ngx'],
  ['/docs/kubernetes', '/en/docs/kubernetes'],
  ['/lizenz', '/en/license'],
];

test.describe('language switch', () => {
  for (const [de, en] of PAIRS) {
    test(`${de} and ${en} link to each other`, async ({ page }) => {
      // The trailing slash loads the prerendered file, whose head search engines read.
      await page.goto(`${de}/`);
      await expect(page.locator('.site-header .locale-switch').first()).toHaveAttribute('href', en);
      await expect(page.locator('link[hreflang="en"]')).toHaveAttribute(
        'href',
        `https://docuvate.de${en}`
      );
      await page.goto(`${en}/`);
      await expect(page.locator('.site-header .locale-switch').first()).toHaveAttribute('href', de);
      await expect(page.locator('h1')).toBeVisible();
    });
  }
});
