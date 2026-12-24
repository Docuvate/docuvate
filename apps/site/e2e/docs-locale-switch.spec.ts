// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';
import { DOCS_GUIDES } from '../src/lib/docsGuides';

const PAIRS: [string, string][] = [
  ...DOCS_GUIDES.map((g): [string, string] => [g.de, `/en${g.en}`]),
  ['/docs/vergleiche/paperless-ngx', '/en/docs/comparisons/paperless-ngx'],
  ['/prism', '/en/prism'],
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
        `https://docuvate.de${en}/`
      );
      await page.goto(`${en}/`);
      await expect(page.locator('.site-header .locale-switch').first()).toHaveAttribute('href', de);
      await expect(page.locator('h1')).toBeVisible();
    });
  }
});
