import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, describe, expect, it } from 'vitest';

import {
  ADMIN_ROUTE_ALLOWLIST,
  collectAdminHttpRoutes,
  unguardedAdminPathRoutes,
} from '../../src/shared/infrastructure/auth/admin-route-audit.js';
import { publicRouteKey } from '../../src/shared/infrastructure/auth/public-route-audit.js';
import { createContractTestApp } from './create-contract-test-app.js';

describe('Administrator route allowlist', () => {
  let app: NestFastifyApplication | undefined;

  afterAll(async () => {
    await app?.close();
  });

  it('every administrative route carries AdminGuard and is listed', async () => {
    const fixture = await createContractTestApp();
    app = fixture.app;

    expect(
      unguardedAdminPathRoutes(app).map(publicRouteKey),
      'Routes under /admin without AdminGuard'
    ).toEqual([]);
    expect(
      collectAdminHttpRoutes(app).map(publicRouteKey),
      'Administrator routes changed: update ADMIN_ROUTE_ALLOWLIST after review'
    ).toEqual(ADMIN_ROUTE_ALLOWLIST.map(publicRouteKey));
  });
});
