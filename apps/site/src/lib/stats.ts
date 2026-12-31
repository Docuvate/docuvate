// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Page views and steps of docuvate.de with our self-hosted Swetrix: no cookies, nothing kept in the
 * browser. The privacy page describes it. Nothing is loaded or sent until the project id is filled in.
 */
const PROJECT_ID = '2QlBq2dPaKkt';
/** Where our Swetrix takes the views, ending in `/log`. */
const API_URL = 'https://analytics.docuvate.de/backend/log';

/** The steps people take; the funnels in Swetrix are made of these names. Never any content. */
export type StatsEvent =
  | 'site_start'
  | 'product_view'
  | 'signup_click'
  | 'waitlist_start'
  | 'waitlist_sent'
  | 'waitlist_confirmed'
  | 'help_open'
  | 'help_sent';

let client: Promise<typeof import('swetrix')> | null = null;

export async function startStats(): Promise<void> {
  if (!PROJECT_ID) return;
  client = import('swetrix').then((swetrix) => {
    swetrix.init(PROJECT_ID, { apiURL: API_URL, respectDNT: true });
    return swetrix;
  });
  await (await client).trackViews();
}

const seen = new Set<StatsEvent>();

/** Counts a step once per page load. */
export function track(event: StatsEvent): void {
  if (seen.has(event)) return;
  seen.add(event);
  void client?.then((swetrix) => swetrix.track({ ev: event })).catch(() => undefined);
}
