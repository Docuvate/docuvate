// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test, type Page } from '@playwright/test';

const label = (page: Page, id: string) =>
  page
    .locator(`#${id} .docs-heading-anchor`)
    .evaluate((el) => getComputedStyle(el, '::after').content.replaceAll('"', ''));
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test.describe('links to headings', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  for (const [path, idle, copied] of [
    ['/docs/modelle', 'Link kopieren', 'Kopiert'],
    ['/en/docs/models', 'Copy link', 'Copied'],
  ] as const) {
    test(`hover shows the link and a click copies it: ${path}`, async ({ page }) => {
      await page.goto(path);
      const anchor = page.locator('#hardware .docs-heading-anchor');
      const toc = await page.locator('.docs-toc-desktop').innerText();
      await expect(anchor).toHaveCSS('opacity', '0');

      await page.locator('#hardware-text').hover();
      await expect(anchor).toHaveCSS('opacity', '1');
      expect(await label(page, 'hardware')).toBe(idle);
      // Nothing may cut the icon off, as the article once did.
      const inside = await anchor.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const article = el.closest('.docs-prose')!.getBoundingClientRect();
        return box.left >= article.left && box.right <= article.right;
      });
      expect(inside).toBe(true);

      const before = await page.evaluate(() => window.scrollY);
      await page.locator('#hardware-text').click();
      await expect(anchor).toHaveAttribute('data-label', copied);
      expect(await clipboard(page)).toBe(page.url());
      expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe(`${path}#hardware`);
      expect(await page.evaluate(() => window.scrollY)).toBe(before);
      expect(await page.locator('.docs-toc-desktop').innerText()).toBe(toc);
      await expect(anchor).toHaveAttribute('data-label', idle, { timeout: 4000 });
    });
  }

  test('the section a link points to keeps its icon', async ({ page }) => {
    await page.goto('/docs/modelle#prism');
    const prism = page.locator('#prism .docs-heading-anchor');
    await expect(prism).toHaveCSS('opacity', '1');
    await page.locator('.docs-toc-desktop a[data-toc-id="hardware"]').click();
    await expect(page.locator('#hardware .docs-heading-anchor')).toHaveCSS('opacity', '1');
    await expect(prism).toHaveCSS('opacity', '0');
  });

  test('works with the keyboard', async ({ page }) => {
    await page.goto('/docs/modelle');
    await page.locator('#prism .docs-heading-anchor').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#prism .docs-heading-anchor')).toHaveAttribute(
      'data-state',
      'copied'
    );
    expect(await clipboard(page)).toMatch(/\/docs\/modelle#prism$/);
  });

  test('selecting the text of a heading copies no link', async ({ page }) => {
    await page.goto('/docs/modelle');
    const box = (await page.locator('#prism-text').boundingBox())!;
    await page.mouse.move(box.x + 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(page.locator('#prism .docs-heading-anchor')).toHaveAttribute('data-state', 'idle');
    expect(new URL(page.url()).hash).toBe('');
  });

  test('says where the link is when the browser refuses to copy', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = () => Promise.reject(new Error('refused'));
    });
    await page.goto('/docs/modelle');
    await page.locator('#prism-text').click();
    await expect(page.locator('#prism .docs-heading-anchor')).toHaveAttribute(
      'data-label',
      'Link in der Adresszeile'
    );
    expect(new URL(page.url()).hash).toBe('#prism');
  });
});

test.describe('links to headings on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('the icon is always visible, pale except for the linked section', async ({ page }) => {
    await page.goto('/docs/modelle#prism');
    const prism = page.locator('#prism .docs-heading-anchor');
    const hardware = page.locator('#hardware .docs-heading-anchor');
    await expect(prism).toHaveCSS('opacity', '1');
    await expect(hardware).toHaveCSS('opacity', '1');
    const color = (el: Element) => getComputedStyle(el).color;
    expect(await hardware.evaluate(color)).not.toBe(await prism.evaluate(color));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
