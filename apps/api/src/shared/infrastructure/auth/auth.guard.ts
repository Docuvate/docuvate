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

import { InstallationMembershipService } from '../../../modules/auth/infrastructure/installation-membership.service.js';
import type { AuthorizationSubject } from '../../domain/authorization.js';
import { buildUserAuthorizationSubject } from '../../domain/user-authorization-subject.js';
import { getAuth } from './better-auth.config.js';
import {
  isPersonalAccessToken,
  PersonalAccessTokenRepository,
  type PersonalAccessTokenScope,
} from './personal-access-tokens.js';
import { IS_PUBLIC_ROUTE_KEY } from './public.decorator.js';
import { ServiceApiKeyRegistry } from './service-api-key.registry.js';

export interface AuthSession {
  user: { id: string; email: string; name: string; role?: string | null };
  session: { id: string; token: string };
}

export type AuthenticatedRequest = FastifyRequest & {
  authSession?: AuthSession;
  authSubject?: AuthorizationSubject;
  /** Set when the caller authenticated with a personal access token. */
  tokenScope?: PersonalAccessTokenScope;
};

/** Session id of requests made with a personal access token (`pat:<token id>`). */
export function isTokenSession(session: AuthSession): boolean {
  return session.session.id.startsWith('pat:');
}

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Read tokens may only read. The MCP endpoint is always POST (JSON-RPC) and checks each
 * tool's scope itself.
 */
function tokenMayCall(scope: PersonalAccessTokenScope, method: string, url: string): boolean {
  if (scope === 'write' || READ_METHODS.has(method.toUpperCase())) return true;
  const path = url.split('?')[0] ?? '';
  return /\/mcp\/?$/.test(path);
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
    private readonly personalTokens: PersonalAccessTokenRepository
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
      req.authSession = {
        user: service.sessionUser,
        session: { id: `service:${service.subject.id}`, token: 'service' },
      };
      req.authSubject = service.subject;
      return true;
    }

    const bearer = extractApiKey(req);
    if (isPersonalAccessToken(bearer)) {
      const token = await this.personalTokens.resolve(bearer);
      if (!token) {
        throw new UnauthorizedException('Invalid or expired access token');
      }
      if (!tokenMayCall(token.scope, req.method, req.url)) {
        throw new ForbiddenException('This access token may only read');
      }
      const membership = await this.installationMembership.loadForUser(token.user.id);
      if (membership.suspended) {
        throw new UnauthorizedException('Account suspended');
      }
      req.authSession = {
        user: token.user,
        session: { id: `pat:${token.id}`, token: 'personal-access-token' },
      };
      req.authSubject = buildUserAuthorizationSubject({
        id: token.user.id,
        installationRole: this.installationMembership.instanceRoleFor(membership),
      });
      req.tokenScope = token.scope;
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
    req.authSession = session;
    req.authSubject = buildUserAuthorizationSubject({
      id: session.user.id,
      installationRole: this.installationMembership.instanceRoleFor(membership),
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
