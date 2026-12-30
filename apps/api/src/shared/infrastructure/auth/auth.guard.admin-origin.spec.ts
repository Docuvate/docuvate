// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { InstallationMembershipService } from '../../../modules/auth/infrastructure/installation-membership.service.js';
import { ForbiddenError } from '../../domain/errors.js';
import { AdminGuard } from './admin.guard.js';
import { AuthGuard } from './auth.guard.js';
import { AuthExtensionHooks } from './auth-extension-hooks.js';
import { httpExecutionContext } from './nest-execution-context.spec-util.js';
import { PersonalAccessTokenRepository } from './personal-access-tokens.js';
import { ServiceApiKeyRegistry } from './service-api-key.registry.js';

vi.mock('./better-auth.config.js', () => ({
  getAuth: () => ({
    api: {
      getSession: () =>
        Promise.resolve({
          user: { id: 'boss', email: 'boss@example.com', name: 'Boss' },
          session: { id: 's1', token: 't' },
        }),
    },
  }),
}));

afterEach(() => vi.unstubAllEnvs());

/** An administrator calls an administrator route at `host`. */
async function administer(host: string): Promise<boolean> {
  const membership = {
    loadForUser: vi.fn().mockResolvedValue({ userId: 'boss', suspended: false }),
    instanceRoleFor: vi.fn(() => 'admin'),
  };
  const moduleRef = await Test.createTestingModule({
    providers: [
      { provide: InstallationMembershipService, useValue: membership },
      { provide: PersonalAccessTokenRepository, useValue: {} },
    ],
  }).compile();
  const guard = new AuthGuard(
    new ServiceApiKeyRegistry(),
    new Reflector(),
    moduleRef.get(InstallationMembershipService),
    moduleRef.get(PersonalAccessTokenRepository),
    new AuthExtensionHooks()
  );
  const context = httpExecutionContext({ headers: { host } });
  // Signed in at both addresses; only the rights differ.
  await expect(guard.canActivate(context)).resolves.toBe(true);
  return new AdminGuard().canActivate(context);
}

describe('administrator rights with an address of their own', () => {
  it('hold only there', async () => {
    vi.stubEnv('DOCUVATE_ADMIN_ORIGIN', 'https://admin.example.com');
    await expect(administer('admin.example.com')).resolves.toBe(true);
    await expect(administer('app.example.com')).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('hold everywhere without one', async () => {
    await expect(administer('app.example.com')).resolves.toBe(true);
  });
});
