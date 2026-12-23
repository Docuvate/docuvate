// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { MarketplaceService } from '../application/marketplace.service.js';
import { PublicMarketplaceController } from './public-marketplace.controller.js';

const list = { categories: [], schemas: [], labelSets: [], automations: [] };

function controller() {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- partial service double
  const service = { listPublic: () => Promise.resolve(list) } as unknown as MarketplaceService;
  return new PublicMarketplaceController(service);
}

describe('PublicMarketplaceController', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('answers when the installation names a public website', async () => {
    vi.stubEnv('DOCUVATE_PUBLIC_FORM_ORIGINS', 'https://docuvate.de');
    await expect(controller().list()).resolves.toBe(list);
  });

  it('keeps the marketplace private everywhere else', () => {
    vi.stubEnv('DOCUVATE_PUBLIC_FORM_ORIGINS', '');
    expect(() => controller().list()).toThrow();
  });
});
