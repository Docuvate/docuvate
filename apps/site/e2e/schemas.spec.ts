import { expect, test } from '@playwright/test';

test.describe('schema gallery showcase', () => {
  test('filters by search and category, links into the app', async ({ page }) => {
    await page.goto('/schemas');
    const cards = page.locator('.schemas-card');
    const all = await cards.count();
    expect(all).toBeGreaterThan(15);
    await page.getByRole('searchbox').fill('kassenbon');
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText('Kassenbon');
    await page.getByRole('searchbox').fill('');
    await page.getByRole('button', { name: 'Energie' }).click();
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeLessThan(all);
    await cards.first().click();
    await expect(page.locator('.schemas-fields tbody tr').first()).toBeVisible();
    const adopt = page.getByRole('link', { name: 'In Docuvate übernehmen' });
    await expect(adopt).toHaveAttribute('href', /^https:\/\/app\.docuvate\.de\/schemas\/gallery\?schema=/);
  });

  test('every detail page is prerendered with its own title', async ({ request }) => {
    const res = await request.get('/schemas/zaehlerstand/');
    expect(res.ok()).toBe(true);
    expect(await res.text()).toContain('<title>Zählerstand');
  });
});
