// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';

for (const [path, field, before, after] of [
  ['/prism/', 'Zu zahlen', 'Vorschlag', 'übernommen'],
  ['/en/prism/', 'To pay', 'suggestion', 'accepted'],
] as const) {
  test(`${path}: a confirmed example changes the decision`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('button', { name: field })).toHaveAttribute('aria-pressed', 'true');
    const decision = page.locator('.prism-example-decision strong');
    await expect(decision).toHaveText(before);
    await page.getByRole('checkbox').check();
    await expect(decision).toHaveText(after);
    await expect(page.locator('.prism-paper [data-state="chosen"]')).toHaveText(/85[.,]68/);
  });

  test(`${path}: every formula is drawn`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const widths = await page
      .locator('.prism-formula use')
      .evaluateAll((uses) => uses.map((use) => (use as SVGUseElement).getBBox().width));
    expect(widths).toHaveLength(23);
    expect(Math.min(...widths)).toBeGreaterThan(0);
  });
}

test('the models page links to the Prism page', async ({ page }) => {
  await page.goto('/docs/modelle/');
  await page.getByRole('link', { name: 'Docuvate Prism' }).click();
  await expect(page.locator('h1')).toHaveText('Feldwerte auswählen statt erzeugen');
});

test('sections are numbered, the sources are not', async ({ page }) => {
  await page.goto('/prism/');
  const numbered = (id: string) =>
    page
      .locator(`#${id} .docs-heading-link`)
      .evaluate((el) => getComputedStyle(el, '::before').content !== 'none');
  expect(await numbered('aufgabe')).toBe(true);
  expect(await numbered('zeichenfolgen')).toBe(true);
  expect(await numbered('quellen')).toBe(false);
});

for (const width of [390, 768, 1024, 1280]) {
  test(`the text has room at ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/prism/');
    const text = (await page.locator('.prism-page .docs-article').boundingBox())!;
    expect(text.width).toBeGreaterThanOrEqual(Math.min(width - 64, 700));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
