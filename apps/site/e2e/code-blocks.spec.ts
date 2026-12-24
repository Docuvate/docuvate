// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test, type Page } from '@playwright/test';

/** Opens a docs page in one language and theme, with a clipboard the test can read. */
async function open(page: Page, path: string, locale = 'de', theme = 'light') {
  await page.addInitScript(
    ([locale, theme]) => {
      localStorage.setItem('docuvate-site-theme', theme as string);
      localStorage.setItem('docuvate-site-locale', locale as string);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text: string) => void Object.assign(window, { copied: text }) },
      });
    },
    [locale, theme]
  );
  await page.goto(path);
}
const copied = (page: Page) => page.evaluate(() => (window as { copied?: string }).copied);

test('a guide shows coloured commands and copies them without the prompt', async ({ page }) => {
  await open(page, '/docs/self-hosting');
  const command = page.locator('.code-block', { hasText: 'scripts/quickstart.sh' });
  await expect(command.locator('.code-name')).toHaveText('bash');
  await command.getByRole('button', { name: 'Kopieren' }).click();
  await expect(command.getByRole('button', { name: 'Kopiert' })).toBeVisible();
  expect(await copied(page)).toBe('bash scripts/quickstart.sh');
  await expect(command.getByRole('button', { name: 'Kopieren' })).toBeVisible({ timeout: 4000 });
});

test('the English page has English buttons', async ({ page }) => {
  await open(page, '/en/docs/sdks', 'en');
  const example = page.locator('.code-block', { hasText: 'src/docuvate.ts' }).first();
  await example.getByRole('button', { name: 'Copy' }).click();
  await expect(example.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await copied(page)).toContain("import { DocuvateClient } from '@docuvate/sdk';\n\nconst");
});

test('long lines scroll inside the block until they are wrapped', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, '/docs/backup-und-upgrade');
  const block = page.locator('.code-block', { hasText: 'pg_dump' });
  const overflow = () => block.locator('pre').evaluate((pre) => pre.scrollWidth - pre.clientWidth);
  expect(await overflow()).toBeGreaterThan(0);
  const wrap = block.getByRole('button', { name: 'Zeilen umbrechen' });
  await wrap.click();
  await expect.poll(overflow).toBe(0);
  await wrap.click();
  await expect.poll(overflow).toBeGreaterThan(0);
});

test('on a phone the lines wrap by themselves', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/docs/backup-und-upgrade');
  const block = page.locator('.code-block', { hasText: 'pg_dump' });
  await expect(block.getByRole('button', { name: 'Zeilen umbrechen' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  expect(await block.locator('pre').evaluate((pre) => pre.scrollWidth - pre.clientWidth)).toBe(0);
});

test('a command is never cut off on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page, '/docs/self-hosting');
  const lines = page.locator('.code-block-command .code-line');
  await expect(lines.first()).toBeVisible();
  const cut = await lines.evaluateAll((all) =>
    all
      .filter((line) => {
        const edge = line.closest('pre')!.getBoundingClientRect().right + 1;
        return [...line.children].some((part) => part.getBoundingClientRect().right > edge);
      })
      .map((line) => line.textContent)
  );
  expect(cut).toEqual([]);
});

for (const [locale, path, label, toast] of [
  ['de', '/docs/api', 'Kopieren', 'In die Zwischenablage kopiert'],
  ['en', '/en/docs/api', 'Copy', 'Copied to the clipboard'],
] as const)
  test(`the API reference copies in the look of the site (${locale})`, async ({ page }) => {
    await open(page, path, locale);
    const button = page.locator('.scalar-code-copy .copy-button').first();
    await button.scrollIntoViewIfNeeded();
    await expect(button).toHaveText(label);
    await expect(button.locator('.sr-only')).toBeVisible();
    await button.click();
    await expect(page.locator('[data-sonner-toast]')).toHaveText(toast);
  });
