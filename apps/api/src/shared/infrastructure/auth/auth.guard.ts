// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyRequest } from 'fastify';

import { INSTANCE_ROLE_MEMBER } from '../../../modules/auth/domain/instance-role.constants.js';
import { InstallationMembershipService } from '../../../modules/auth/infrastructure/installation-membership.service.js';
import type { AuthorizationSubject } from '../../domain/authorization.js';
import { buildUserAuthorizationSubject } from '../../domain/user-authorization-subject.js';
import type { DatabaseSession } from '../database/request-database-session.js';
import { mayAdministerAt } from './admin-origin.js';
import { AuthExtensionHooks, type SessionScope } from './auth-extension-hooks.js';
import { getAuth } from './better-auth.config.js';
import { isInProcessCall } from './in-process-call.js';
import {
  isPersonalAccessToken,
  PersonalAccessTokenRepository,
  type PersonalAccessTokenScope,
} from './personal-access-tokens.js';
import { IS_PUBLIC_ROUTE_KEY } from './public.decorator.js';
import { ServiceApiKeyRegistry } from './service-api-key.registry.js';

export interface AuthSession {
  /**
   * `id` is the owner key of the data the request works on (the person's own id unless an
   * extension scopes them elsewhere); `actorId` is the signed-in person. Data is scoped by `id`,
   * identity checks use `actorId`.
   */
  user: {
    id: string;
    email: string;
    name: string;
    role?: string | null;
    actorId?: string;
    scopeRole?: string;
    ownsScope?: boolean;
  };
  session: { id: string; token: string };
}

export type AuthenticatedRequest = FastifyRequest & {
  authSession?: AuthSession;
  authSubject?: AuthorizationSubject;
  /** How the database limits this person, if an extension does so. */
  databaseSession?: DatabaseSession;
  /** Set for administrators' routes and services: their queries are not limited to one tenant. */
  instanceWide?: boolean;
  /** Set when the caller authenticated with a personal access token. */
  tokenScope?: PersonalAccessTokenScope;
  /** Set when that token is the key of an agent. */
  isAgentToken?: boolean;
};

/** Session id of requests made with a personal access token (`pat:<token id>`). */
export function isTokenSession(session: AuthSession): boolean {
  return session.session.id.startsWith('pat:');
}

/** The signed-in person, as opposed to the owner key of the data the request works on. */
export function actorIdOf(session: AuthSession): string {
  return session.user.actorId ?? session.user.id;
}

function inScope(user: AuthSession['user'], scope: SessionScope | null): AuthSession['user'] {
  if (!scope) return user;
  return {
    ...user,
    id: scope.scopeId,
    actorId: user.id,
    scopeRole: scope.role,
    ...(scope.owner ? { ownsScope: true } : {}),
  };
}

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Read tokens may only read. The MCP endpoint is always POST (JSON-RPC) and checks each
 * tool's scope itself.
 */
function tokenMayCall(scope: PersonalAccessTokenScope, req: FastifyRequest): boolean {
  return scope === 'write' || READ_METHODS.has(req.method.toUpperCase()) || isMcpRoute(req);
}

/** Goes by the route the router matched, not by the text of the requested URL. */
function isMcpRoute(req: FastifyRequest): boolean {
  return /\/mcp\/?$/.test(req.routeOptions.url ?? '');
}

function extractApiKey(req: FastifyRequest): string | undefined {
  const header = req.headers['x-docuvate-api-key'];
  if (typeof header === 'string' && header.trim()) return header.trim();
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return undefined;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly apiKeys: ServiceApiKeyRegistry,
    private readonly reflector: Reflector,
    private readonly installationMembership: InstallationMembershipService,
    private readonly personalTokens: PersonalAccessTokenRepository,
    private readonly hooks: AuthExtensionHooks
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_ROUTE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const service = this.apiKeys.resolve(extractApiKey(req));
    if (service) {
      const membership = await this.installationMembership.loadForUser(service.subject.tenantId);
      if (membership.suspended) {
        throw new UnauthorizedException('Account suspended');
      }
      const scope = await this.hooks.resolveScope(service.subject.tenantId);
      req.databaseSession = scope?.database;
      req.authSession = {
        user: inScope(service.sessionUser, scope),
        session: { id: `service:${service.subject.id}`, token: 'service' },
      };
      req.instanceWide = true;
      req.authSubject = { ...service.subject, dataOwnerId: req.authSession.user.id };
      return true;
    }

    const bearer = extractApiKey(req);
    if (isPersonalAccessToken(bearer)) {
      const token = await this.personalTokens.resolve(bearer);
      if (!token) {
        throw new UnauthorizedException('Invalid or expired access token');
      }
      if (!tokenMayCall(token.scope, req)) {
        throw new ForbiddenException('This access token may only read');
      }
      // The MCP endpoint knows what an agent may see and do; the REST API does not.
      if (token.isAgent && !isMcpRoute(req) && !isInProcessCall(req.headers)) {
        throw new ForbiddenException('This key works on the MCP endpoint only');
      }
      const membership = await this.installationMembership.loadForUser(token.user.id);
      if (membership.suspended) {
        throw new UnauthorizedException('Account suspended');
      }
      const scope = await this.hooks.resolveScope(token.user.id);
      req.databaseSession = scope?.database;
      req.authSession = {
        user: inScope(token.user, scope),
        session: { id: `pat:${token.id}`, token: 'personal-access-token' },
      };
      req.authSubject = buildUserAuthorizationSubject({
        id: token.user.id,
        dataOwnerId: req.authSession.user.id,
        installationRole: this.installationMembership.instanceRoleFor(membership),
      });
      req.tokenScope = token.scope;
      req.isAgentToken = token.isAgent;
      return true;
    }

    const headers = fromNodeHeaders(req.headers);
    const session = await getAuth().api.getSession({ headers });
    if (!session?.user) {
      throw new UnauthorizedException('Not authenticated');
    }
    const membership = await this.installationMembership.loadForUser(session.user.id);
    if (membership.suspended) {
      throw new UnauthorizedException('Account suspended');
    }
    if (membership.secondFactorMissing) {
      throw new ForbiddenException('auth.errors.secondFactorRequired');
    }
    const scope = await this.hooks.resolveScope(session.user.id);
    req.databaseSession = scope?.database;
    req.authSession = {
      ...session,
      user: inScope(session.user, scope),
    };
    req.authSubject = buildUserAuthorizationSubject({
      id: session.user.id,
      dataOwnerId: req.authSession.user.id,
      installationRole: mayAdministerAt(req.headers.host)
        ? this.installationMembership.instanceRoleFor(membership)
        : INSTANCE_ROLE_MEMBER,
    });
    return true;
  }
}

export const Session = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthSession => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.authSession) {
      throw new UnauthorizedException('Not authenticated');
    }
    return req.authSession;
  }
);

export const AuthSubject = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthorizationSubject => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.authSubject) {
      throw new UnauthorizedException('Not authenticated');
    }
    return req.authSubject;
  }
);
