// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The web app at "/": every page renders cleanly, and a person's corrections stay. */
import { randomUUID } from 'node:crypto';

import AxeBuilder from '@axe-core/playwright';
import { type APIRequestContext, expect, type Page, test } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';

import { smokeFixtureCredentials, smokeFixtureStoragePath } from '../../helpers/smoke-fixture-auth';
import { waitForDocumentExtractionReady } from '../../helpers/wait-for-layout-ir';

const apiBase = process.env['E2E_API_URL'] ?? 'http://localhost:3001';
const webOrigin = process.env['E2E_WEB_URL'] ?? 'http://localhost:5173';

const PAGES = [
  'overview',
  'documents',
  'folders',
  'data',
  'deadlines',
  'tasks',
  'automations',
  'agents',
  'schemas',
  'labels',
  'marketplace',
  'connectors',
  'settings',
  'settings/account',
  'settings/api',
];

const VIEWS = [
  { name: 'desktop light', size: { width: 1440, height: 900 }, colorScheme: 'light' },
  { name: 'phone dark', size: { width: 390, height: 844 }, colorScheme: 'dark' },
] as const;

test.use({ storageState: smokeFixtureStoragePath(), locale: 'de-DE' });

function idOf(body: unknown): string {
  if (typeof body === 'object' && body !== null && 'id' in body && typeof body.id === 'string') {
    return body.id;
  }
  throw new Error(`no id in ${JSON.stringify(body)}`);
}

async function create(request: APIRequestContext, route: string, data?: object): Promise<unknown> {
  const res = await request.post(`${apiBase}/v1${route}`, {
    headers: { origin: webOrigin },
    data,
  });
  expect(res.ok(), `${route}: ${await res.text()}`).toBeTruthy();
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function open(page: Page, route: string): Promise<void> {
  await page.goto(`/${route}`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.main')).toBeVisible({ timeout: 30_000 });
}

/** What sticks out of the bar below the document or lies under the mascot. */
function outsideOfStatusBar(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const bar = document.querySelector('.status');
    const mascot = document.querySelector('.masc');
    if (!bar || !mascot) return ['no bar or no mascot'];
    const { top, bottom } = bar.getBoundingClientRect();
    const right = mascot.getBoundingClientRect().left;
    return [...bar.children]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        return (
          box.width > 0 && (box.top < top || box.bottom > bottom + 1 || box.right > right + 1)
        );
      })
      .map((el) => el.getAttribute('aria-label') ?? el.textContent ?? '');
  });
}

for (const view of VIEWS) {
  test(`pages render without errors, side scrolling or weak contrast (${view.name})`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize(view.size);
    await page.emulateMedia({ colorScheme: view.colorScheme, reducedMotion: 'reduce' });
    for (const route of PAGES) {
      await test.step(route, async () => {
        await open(page, route);
        await expect(page.locator('.main').getByRole('heading').first()).toBeVisible();
        await expect(page.getByText('Diese Seite gibt es nicht')).toHaveCount(0);
        const sideways = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(sideways, `${route} scrolls sideways`).toBeLessThanOrEqual(0);
        const { violations } = await new AxeBuilder({ page })
          .withRules(['color-contrast'])
          .analyze();
        const weak = violations.flatMap((v) => v.nodes.map((n) => n.html));
        expect.soft(weak, `${route}: contrast`).toEqual([]);
        expect(errors, route).toEqual([]);
      });
    }
  });
}

test.describe('without a session', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const view of VIEWS) {
    test(`sign-in is readable, fits the window and works (${view.name})`, async ({ page }) => {
      await page.setViewportSize(view.size);
      await page.emulateMedia({ colorScheme: view.colorScheme, reducedMotion: 'reduce' });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      // Next to it stands the button for a passkey; a code can follow the password.
      const button = page.getByRole('button', { name: 'Weiter', exact: true });
      await expect(button).toBeInViewport({ ratio: 1 });
      const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(violations.flatMap((v) => v.nodes.map((n) => n.html))).toEqual([]);

      const { email, password } = smokeFixtureCredentials();
      await page.getByLabel('E-Mail').fill(email);
      // The API allows three sign-ins in ten seconds, so only one view tries a wrong password.
      if (view === VIEWS[0]) {
        await page.getByLabel('Passwort', { exact: true }).fill('falsch');
        await button.click();
        await expect(page.getByRole('alert')).toBeVisible();
      }
      await page.getByLabel('Passwort', { exact: true }).fill(password);
      await button.click();
      await expect(page.locator('.side')).toBeAttached({ timeout: 30_000 });
    });
  }
});

test('the set-up opens on the first start, once', async ({ page, request }) => {
  const res = await request.patch(`${apiBase}/v1/settings`, {
    headers: { origin: webOrigin },
    data: { setupSeen: false },
  });
  expect(res.ok(), await res.text()).toBeTruthy();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const skip = page.getByRole('button', { name: 'Überspringen' });
  await expect(skip).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  expect(violations.flatMap((v) => v.nodes.map((n) => n.html))).toEqual([]);
  await skip.click();
  await expect(page.locator('.main')).toBeVisible();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.main')).toBeVisible();
  await expect(skip).toHaveCount(0);
});

test('a title and a value entered by a person stay after a reload', async ({ page, request }) => {
  test.setTimeout(420_000);
  const mark = randomUUID().slice(0, 8);
  // Its own text: a copy of another document would be held back as a possible duplicate.
  const file = await PDFDocument.create();
  file.addPage().drawText(`Probe ${mark} fuer Alex Testmann, Vorgang ${randomUUID()}`, {
    x: 40,
    y: 700,
    size: 12,
  });
  const pdf = Buffer.from(await file.save());
  const upload = await request.post(`${apiBase}/v1/documents`, {
    headers: { origin: webOrigin },
    multipart: { file: { name: `web-${mark}.pdf`, mimeType: 'application/pdf', buffer: pdf } },
  });
  expect(upload.ok(), await upload.text()).toBeTruthy();
  const docId = idOf(await upload.json());
  await waitForDocumentExtractionReady(request, apiBase, webOrigin, docId);

  const tagId = idOf(await create(request, '/tags', { name: `Probe ${mark}` }));
  const schemaId = idOf(
    await create(request, '/extraction-schemas', {
      name: `Probe ${mark}`,
      icon: 'file-text',
      description: '',
      draft: {
        labelIds: [tagId],
        fields: [
          {
            key: 'probe_datum',
            label: `Probewert ${mark}`,
            fieldType: 'date',
            required: true,
            description: '',
            positiveExamples: [],
            negativeExamples: [],
            showInFilter: false,
            role: null,
          },
        ],
      },
    })
  );
  try {
    await create(request, `/extraction-schemas/${schemaId}/publish`, {});
    await create(request, `/documents/${docId}/tags/${tagId}`);
    await waitForDocumentExtractionReady(request, apiBase, webOrigin, docId);

    await open(page, `tasks/${docId}`);
    await expect(page.getByRole('heading', { name: new RegExp(`Probewert ${mark}`) })).toBeVisible({
      timeout: 60_000,
    });
    if ((await page.locator('.qa-r form').count()) === 0) await page.keyboard.press('e');
    await page.locator('.qa-r form input').fill('5.12.2026');
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByText(/korrigiert|gespeichert|ergänzt/i).first()).toBeVisible();

    await open(page, `doc/${docId}`);
    const title = page.getByLabel('Titel', { exact: true });
    await title.fill(`Titel ${mark}`);
    await title.press('Tab');
    await expect(page.getByText(`Titel ${mark}`).first()).toBeVisible();
    await page.waitForLoadState('networkidle');

    await page.reload();
    await expect(page.getByLabel('Titel', { exact: true })).toHaveValue(`Titel ${mark}`);
    await expect(page.getByText('05.12.2026').first()).toBeVisible();

    for (const width of [1440, 1024, 390, 360]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(page.getByRole('button', { name: 'Dokument löschen' })).toBeInViewport({
        ratio: 1,
      });
      expect(await outsideOfStatusBar(page), `bar below the document at ${width}px`).toEqual([]);
    }
  } finally {
    const headers = { origin: webOrigin };
    await request.delete(`${apiBase}/v1/extraction-schemas/${schemaId}`, { headers });
    await request.delete(`${apiBase}/v1/tags/${tagId}`, { headers });
    await request.delete(`${apiBase}/v1/documents/${docId}`, { headers });
  }
});
