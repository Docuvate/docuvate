import { AUTOMATION_TEMPLATES } from '@docuvate/contracts';
import { expect, test } from '@playwright/test';

test.describe('schema gallery showcase', () => {
  test('filters by search and category, links into the app', async ({ page }) => {
    await page.goto('/marktplatz');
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
    await expect(adopt).toHaveAttribute(
      'href',
      /^https:\/\/app\.docuvate\.de\/marketplace\?schema=/
    );
  });

  test('every detail page is prerendered with its own title', async ({ request }) => {
    const res = await request.get('/schemas/zaehlerstand/');
    expect(res.ok()).toBe(true);
    expect(await res.text()).toContain('<title>Zählerstand');
  });

  test('label sets tab lists sets and links into the app', async ({ page }) => {
    await page.goto('/marktplatz/labels');
    await expect(page.locator('.schemas-card').first()).toBeVisible();
    await page.getByRole('link', { name: /Steuererklärung/ }).click();
    await expect(page.locator('.schemas-fields tbody tr')).not.toHaveCount(0);
    await expect(page.getByRole('link', { name: 'In Docuvate übernehmen' })).toHaveAttribute(
      'href',
      'https://app.docuvate.de/marketplace/labels?labels=steuer'
    );
  });

  test('automations tab lists the same ones as the app and explains each', async ({ page }) => {
    await page.goto('/marktplatz/automationen');
    const cards = page.locator('.schemas-card');
    await expect(cards).toHaveCount(AUTOMATION_TEMPLATES.length);
    await page.getByRole('button', { name: 'Fristen' }).click();
    await expect(cards).toHaveCount(
      AUTOMATION_TEMPLATES.filter((t) => t.category === 'Fristen').length
    );
    await cards.filter({ hasText: 'Kündigungsfristen' }).click();
    await expect(page.locator('.automation-flow')).toContainText('in höchstens 60 Tagen');
    await expect(page.locator('.automation-flow')).toContainText('Weiterlaufen lassen');
    await expect(page.getByRole('link', { name: 'Im Marktplatz der App öffnen' })).toHaveAttribute(
      'href',
      'https://app.docuvate.de/marketplace/automations'
    );
  });
});
