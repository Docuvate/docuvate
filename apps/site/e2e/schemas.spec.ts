import { AUTOMATION_TEMPLATES, MARKETPLACE_CATEGORIES } from '@docuvate/contracts';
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
    await cards.first().hover();
    await expect(cards.first()).toHaveCSS('text-decoration-line', 'none');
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

  test('the English marketplace is in English and names the German entry in the app', async ({
    page,
  }) => {
    await page.goto('/en/marktplatz');
    await page.getByRole('searchbox').fill('Eingangsrechnung');
    await page.getByRole('link', { name: /Supplier invoice/ }).click();
    await expect(page).toHaveTitle(/^Supplier invoice: Schema with \d+ fields/);
    await expect(page.locator('.schemas-fields')).toContainText('Invoice number');
    await expect(page.locator('.schemas-detail-head')).toContainText(
      'In the app: Eingangsrechnung'
    );
  });

  test('label sets tab lists sets and links into the app', async ({ page }) => {
    await page.goto('/marktplatz/labels');
    await expect(page.locator('.schemas-card').first()).toBeVisible();
    await page.getByRole('link', { name: /^Steuererklärung/ }).click();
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

  test.describe('entries from the app', () => {
    const LIVE = 'https://app.docuvate.de/api/v1/public/marketplace';
    const community = {
      id: 'c-hund12345',
      name: 'Hundesteuer',
      icon: 'receipt',
      category: 'haustiere',
      description: 'Bescheide über Hundesteuer.',
      tags: [],
      author: 'Community',
      version: 1,
      license: 'CC BY 4.0',
      source: 'community',
      fields: [{ key: 'betrag', label: 'Betrag', type: 'currency', description: 'Steuer im Jahr' }],
    };
    const live = {
      categories: [...MARKETPLACE_CATEGORIES, { id: 'haustiere', label: 'Haustiere' }],
      schemas: [community],
      labelSets: [],
      automations: [
        {
          id: 'later',
          name: 'Neue Automation',
          icon: 'unknown',
          category: 'Daten',
          desc: 'Kennt diese Website noch nicht.',
          definition: {
            parameters: [],
            events: [{ id: 'someday' }],
            mode: 'all',
            conditions: [],
            actions: [],
            question: null,
          },
        },
      ],
    };

    test('replace the shipped list, also on a direct link', async ({ page }) => {
      await page.route(LIVE, (r) => r.fulfill({ json: live }));
      await page.goto('/marktplatz');
      await expect(page.locator('.schemas-card')).toHaveCount(1);
      // a category this website does not know yet has its name from the app
      await expect(page.locator('.schemas-card-meta')).toHaveText(/^Haustiere · /);
      await page.locator('.schemas-card').click();
      await expect(page.locator('h1')).toHaveText('Hundesteuer');
      await expect(page.locator('.schemas-fields')).toContainText('Steuer im Jahr');
      await page.goto('/marktplatz/automationen');
      // the shipped entries stay visible until the answer is there
      await expect(page.locator('.schemas-card')).toHaveCount(1);
      await page.locator('.schemas-card').click();
      await expect(page.locator('.schemas-lead')).toHaveText('Kennt diese Website noch nicht.');
    });

    test('fall back to the shipped list when the app does not answer', async ({ page }) => {
      await page.route(LIVE, (r) => r.fulfill({ status: 503, body: '' }));
      const asked = page.waitForResponse(LIVE);
      await page.goto('/marktplatz');
      await asked;
      expect(await page.locator('.schemas-card').count()).toBeGreaterThan(15);
      await page.goto('/404.html');
      await expect(page.locator('h1')).toHaveText('Diese Seite gibt es nicht');
    });
  });
});
