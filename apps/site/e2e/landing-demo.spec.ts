// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { expect, test } from '@playwright/test';

test.describe('question to try in the hero', () => {
  test('confirming puts the date and the reminder into the calendar', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Ja, stimmt' }).click();
    const card = page.locator('.lp-ask');
    await expect(card).toContainText('Mittwoch, 31. März 2027');
    await expect(card).toContainText('17. März');
    await expect(card.locator('.is-day')).toHaveText('31');
    await page.getByRole('button', { name: 'Noch einmal' }).click();
    await expect(page.getByRole('button', { name: 'Ja, stimmt' })).toBeVisible();
  });

  test('a correction counts, also when the reminder falls into the month before', async ({
    page,
  }) => {
    await page.goto('/en');
    await page.getByRole('button', { name: 'Change', exact: true }).click();
    await expect(page.locator('#demo-date')).toBeFocused();
    await page.locator('#demo-date').fill('2028-03-05');
    await page.getByRole('button', { name: 'Save' }).click();
    const card = page.locator('.lp-ask');
    await expect(card).toContainText('Sunday, 5 March 2028');
    await expect(card).toContainText('20 February');
    await expect(card).toContainText('Your date counts');
  });

  test('the reading comes first, then the question', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.lp-ask')).toBeHidden();
    await expect(page.locator('.lp-ask')).toBeVisible();
    await expect(page.locator('.lp-paper')).toContainText(/Schema:\s*Vertrag.*Label:\s*Strom/);
    await expect(page.locator('.lp-paper')).toContainText('Laufzeitende');
  });

  test('on a phone the reading waits until the paper is seen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto('/');
    await expect(page.locator('.lp-demo')).toHaveClass(/is-waiting/);
    // longer than the whole reading takes
    await page.waitForTimeout(4000);
    await expect(page.locator('.lp-ask')).toBeHidden();
    await page.locator('.lp-paper').evaluate((el) => el.scrollIntoView());
    await expect(page.locator('.lp-ask')).toBeVisible();
  });

  test('without motion everything is there at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto('/');
    await expect(page.locator('.lp-ask')).toBeVisible({ timeout: 500 });
  });

  test('the question never covers the marked date', async ({ page }) => {
    for (const width of [390, 800, 1024, 1180, 1200, 1360, 1720]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const mark = await page.locator('.lp-paper mark').boundingBox();
      const ask = await page.locator('.lp-ask').boundingBox();
      if (!mark || !ask) throw new Error('missing');
      const apart = mark.x + mark.width <= ask.x || mark.y + mark.height <= ask.y;
      expect(apart, `width ${width}`).toBe(true);
    }
  });
});

test('the light of the waitlist stays behind the mascot on every screen', async ({ page }) => {
  for (const width of [3440, 1920, 1280, 1024, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const off = await page.evaluate(() => {
      const band = document.querySelector('#beta');
      const mascot = document.querySelector('.lp-mascot-cta');
      if (!band || !mascot) return null;
      // resolve the position the gradient uses to pixels
      const probe = document.createElement('i');
      const [x = '', y = ''] = getComputedStyle(band)
        .getPropertyValue('--lp-beta-light')
        .trim()
        .split(/ (?=\S+$)/);
      probe.style.cssText = `position:absolute;left:${x};top:${y}`;
      (band as HTMLElement).style.position = 'relative';
      band.append(probe);
      const p = probe.getBoundingClientRect();
      const m = mascot.getBoundingClientRect();
      return [p.x - (m.x + m.width / 2), p.y - (m.y + m.height / 2)].map(Math.abs);
    });
    expect(off, String(width)).not.toBeNull();
    for (const distance of off ?? []) expect(distance, String(width)).toBeLessThan(60);
  }
});
