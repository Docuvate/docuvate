// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { readFile } from 'node:fs/promises';

import { expect, test } from '@playwright/test';

import { daysBetween, lastNoticeDay, noticeCalendar } from '../src/lib/noticeDeadline';

test.describe('notice period', () => {
  test('last day on which a notice may arrive', () => {
    const cases: [string, number, 'days' | 'weeks' | 'months', string][] = [
      ['2027-06-30', 3, 'months', '2027-03-31'],
      ['2026-12-31', 1, 'months', '2026-11-30'],
      ['2027-02-28', 3, 'months', '2026-11-30'],
      ['2028-02-29', 1, 'months', '2028-01-31'],
      ['2028-02-28', 1, 'months', '2028-01-28'],
      ['2027-03-30', 1, 'months', '2027-02-28'],
      ['2027-04-15', 3, 'months', '2027-01-15'],
      ['2027-01-15', 12, 'months', '2026-01-15'],
      ['2027-01-14', 2, 'weeks', '2026-12-31'],
      ['2027-01-01', 30, 'days', '2026-12-02'],
      ['2027-01-01', 0, 'days', '2027-01-01'],
    ];
    for (const [end, amount, unit, expected] of cases) {
      expect(lastNoticeDay(end, amount, unit), `${end} ${amount} ${unit}`).toBe(expected);
    }
    for (const bad of ['', '2027-02-30', '30.06.2027']) {
      expect(lastNoticeDay(bad, 3, 'months')).toBeNull();
    }
    expect(lastNoticeDay('2027-06-30', 1.5, 'months')).toBeNull();
    expect(daysBetween('2026-12-23', '2027-01-01')).toBe(9);
  });

  /** §§ 187, 188 BGB, written the other way round: when does a period that starts by a notice end? */
  test('is the latest day whose period still ends in time, for every day of four years', () => {
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const plusMonths = (day: string, months: number) => {
      const [y = 0, m = 0, d = 0] = day.split('-').map(Number);
      const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
      return iso(new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))));
    };
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2030, 0, 1); t += 86_400_000) {
      const end = iso(new Date(t));
      for (const months of [1, 2, 3, 6, 12]) {
        const day = lastNoticeDay(end, months, 'months') ?? '';
        const next = iso(new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000));
        expect(plusMonths(day, months) <= end, `${end} -${months}`).toBe(true);
        expect(plusMonths(next, months) > end, `${end} -${months} is the latest`).toBe(true);
      }
    }
  });

  test('calendar entry is valid iCalendar', () => {
    const ics = noticeCalendar({
      day: '2026-12-31',
      title: 'Letzter Kündigungstag: Strom; Gas, Büro',
      description: 'ä'.repeat(120),
      now: new Date('2026-12-23T10:00:00.000Z'),
    });
    expect(ics).toContain('DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\n');
    expect(ics).toContain('DTSTAMP:20261223T100000Z');
    expect(ics).toContain('Strom\\; Gas\\, Büro');
    for (const line of ics.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  });

  test('is not part of the published site', async ({ request }) => {
    test.skip(process.env.VITE_PREVIEW_TOOLS === 'true', 'preview build');
    for (const file of ['/sitemap.xml', '/llms.txt', '/']) {
      expect(await (await request.get(file)).text()).not.toMatch(/kuendigungsfrist"|notice-period/);
    }
  });

  test('page: from the contract to the calendar', async ({ page }) => {
    test.skip(process.env.VITE_PREVIEW_TOOLS !== 'true', 'only in the preview build');
    await page.clock.setFixedTime(new Date('2026-12-23T10:00:00'));
    await page.goto('/werkzeuge/kuendigungsfrist');
    await expect(page.locator('.notice-tool-day')).toHaveCount(0);
    await page.getByLabel('Vertrag endet am').fill('2027-06-30');
    await page.getByLabel('Vertrag (optional)').fill('Strom');
    await expect(page.locator('.notice-tool-day')).toHaveText('Mittwoch, 31. März 2027');
    await expect(page.locator('.notice-tool-result')).toContainText('Noch 98 Tage.');
    const waiting = page.waitForEvent('download');
    await page.getByRole('button', { name: 'In den Kalender' }).click();
    const file = await (await waiting).path();
    expect(await readFile(file, 'utf8')).toContain('SUMMARY:Letzter Kündigungstag: Strom');

    await page.getByLabel('Vertrag endet am').fill('2027-01-31');
    await expect(page.locator('.notice-tool-result')).toContainText('schon vorbei');
    await expect(page.getByRole('button', { name: 'In den Kalender' })).toHaveCount(0);
    await page.goto('/en/tools/notice-period');
    await expect(page.locator('h1')).toHaveText('When do I have to give notice?');
  });
});
