// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';

import { InstallationMembershipService } from '../../../modules/auth/infrastructure/installation-membership.service.js';
import { AuthGuard } from './auth.guard.js';
import { AuthExtensionHooks } from './auth-extension-hooks.js';
import { httpExecutionContext } from './nest-execution-context.spec-util.js';
import { PersonalAccessTokenRepository } from './personal-access-tokens.js';
import { ServiceApiKeyRegistry } from './service-api-key.registry.js';

describe('AuthGuard', () => {
  it('rejects service API keys bound to a suspended user', async () => {
    const apiKeys = new ServiceApiKeyRegistry();
    vi.spyOn(apiKeys, 'resolve').mockReturnValue({
      sessionUser: { id: 'user-1', email: 'u@example.com', name: 'U' },
      subject: {
        kind: 'service',
        id: 'svc',
        tenantId: 'user-1',
        roles: ['integrator'],
        claims: ['document:read'],
      },
    });
    const installationMembership = {
      loadForUser: vi.fn().mockResolvedValue({
        userId: 'user-1',
        dbRole: 'installation_member',
        suspended: true,
        suspensionReason: 'test',
      }),
      instanceRoleFor: vi.fn(),
    };
    const reflector = { getAllAndOverride: vi.fn(() => false) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        {
          provide: AuthGuard,
          useFactory: (
            registry: ServiceApiKeyRegistry,
            reflectorService: Reflector,
            membership: InstallationMembershipService,
            tokens: PersonalAccessTokenRepository,
            hooks: AuthExtensionHooks
          ) => new AuthGuard(registry, reflectorService, membership, tokens, hooks),
          inject: [
            ServiceApiKeyRegistry,
            Reflector,
            InstallationMembershipService,
            PersonalAccessTokenRepository,
            AuthExtensionHooks,
          ],
        },
        { provide: ServiceApiKeyRegistry, useValue: apiKeys },
        { provide: Reflector, useValue: reflector },
        { provide: InstallationMembershipService, useValue: installationMembership },
        { provide: PersonalAccessTokenRepository, useValue: { resolve: vi.fn() } },
        AuthExtensionHooks,
      ],
    }).compile();
    const guard = moduleRef.get(AuthGuard);

    const context = httpExecutionContext({
      headers: { 'x-docuvate-api-key': 'secret' },
    });

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  describe('personal access tokens', () => {
    const readToken = {
      id: 'tok-1',
      scope: 'read' as const,
      user: { id: 'user-1', email: 'u@example.com', name: 'U' },
    };
    async function guardWith(
      token: typeof readToken | null,
      hooks = new AuthExtensionHooks()
    ): Promise<AuthGuard> {
      const moduleRef = await Test.createTestingModule({
        providers: [
          {
            provide: AuthGuard,
            useFactory: (
              registry: ServiceApiKeyRegistry,
              reflectorService: Reflector,
              membership: InstallationMembershipService,
              tokens: PersonalAccessTokenRepository,
              hooks: AuthExtensionHooks
            ) => new AuthGuard(registry, reflectorService, membership, tokens, hooks),
            inject: [
              ServiceApiKeyRegistry,
              Reflector,
              InstallationMembershipService,
              PersonalAccessTokenRepository,
              AuthExtensionHooks,
            ],
          },
          { provide: ServiceApiKeyRegistry, useValue: new ServiceApiKeyRegistry() },
          { provide: Reflector, useValue: { getAllAndOverride: vi.fn(() => false) } },
          {
            provide: InstallationMembershipService,
            useValue: {
              loadForUser: vi.fn().mockResolvedValue({ userId: 'user-1', suspended: false }),
              instanceRoleFor: vi.fn(() => 'member'),
            },
          },
          {
            provide: PersonalAccessTokenRepository,
            useValue: { resolve: vi.fn().mockResolvedValue(token) },
          },
          { provide: AuthExtensionHooks, useValue: hooks },
        ],
      }).compile();
      return moduleRef.get(AuthGuard);
    }
    const request = (method: string, url: string, route = url) => ({
      method,
      url,
      routeOptions: { url: route },
      headers: { authorization: 'Bearer dvt_abcdefghijklmnopqrstuvwxyz' },
    });

    it('lets a read token read', async () => {
      const req = request('GET', '/v1/documents');
      const guard = await guardWith(readToken);
      await expect(guard.canActivate(httpExecutionContext(req))).resolves.toBe(true);
      expect(req).toMatchObject({
        tokenScope: 'read',
        authSession: { session: { id: 'pat:tok-1' } },
      });
    });

    it('works on the signed-in persons own data without an extension', async () => {
      const req = request('GET', '/v1/documents');
      await (await guardWith(readToken)).canActivate(httpExecutionContext(req));
      expect(req).toMatchObject({ authSession: { user: { id: 'user-1' } } });
    });

    it('scopes the request to what a registered extension resolves, keeping the actor', async () => {
      const hooks = new AuthExtensionHooks();
      hooks.setSessionScopeResolver({
        resolve: vi.fn().mockResolvedValue({ scopeId: 'team-9', role: 'admin', owner: true }),
      });
      const req = request('GET', '/v1/documents');
      await (await guardWith(readToken, hooks)).canActivate(httpExecutionContext(req));
      expect(req).toMatchObject({
        authSession: {
          user: { id: 'team-9', actorId: 'user-1', scopeRole: 'admin', ownsScope: true },
        },
        authSubject: { id: 'user-1', dataOwnerId: 'team-9' },
      });
    });

    it('refuses changes with a read token', async () => {
      const guard = await guardWith(readToken);
      await expect(
        guard.canActivate(httpExecutionContext(request('PATCH', '/v1/documents/x')))
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('lets a read token call the MCP endpoint', async () => {
      const guard = await guardWith(readToken);
      await expect(
        guard.canActivate(httpExecutionContext(request('POST', '/v1/mcp')))
      ).resolves.toBe(true);
    });

    it('goes by the matched route, not by how the URL ends', async () => {
      const guard = await guardWith(readToken);
      await expect(
        guard.canActivate(
          httpExecutionContext(request('DELETE', '/v1/documents/x#/mcp', '/v1/documents/:id'))
        )
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('rejects unknown, revoked or expired tokens', async () => {
      const guard = await guardWith(null);
      await expect(
        guard.canActivate(httpExecutionContext(request('GET', '/v1/documents')))
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
