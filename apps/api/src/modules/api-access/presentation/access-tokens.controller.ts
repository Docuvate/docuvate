// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';

import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../../shared/domain/errors.js';
import { Audited } from '../../../shared/infrastructure/audit/audited.decorator.js';
import {
  actorIdOf,
  AuthGuard,
  type AuthSession,
  isTokenSession,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import {
  PersonalAccessTokenLimitError,
  type PersonalAccessTokenRecord,
  PersonalAccessTokenRepository,
} from '../../../shared/infrastructure/auth/personal-access-tokens.js';
import { CreateAccessTokenRequestDto } from '../../../shared/presentation/dtos/access-tokens.dto.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { isUuid } from '../../document-regions/domain/parse-uuid.js';

const DAY_MS = 86_400_000;

/** Tokens are managed by a signed-in person only, so a leaked token cannot mint new ones. */
function assertInteractive(session: AuthSession): void {
  if (isTokenSession(session)) {
    throw new ForbiddenError('accessTokens.errors.signInRequired');
  }
}

function expiryOf(body: CreateAccessTokenRequestDto): Date | null {
  if (body.expiresAt) {
    const at = new Date(body.expiresAt);
    if (at.getTime() <= Date.now()) throw new ValidationError('accessTokens.errors.expired');
    return at;
  }
  return body.expiresInDays ? new Date(Date.now() + body.expiresInDays * DAY_MS) : null;
}

@ApiDocuvateController('access-tokens')
@Controller('access-tokens')
@UseGuards(AuthGuard)
export class AccessTokensController {
  constructor(private readonly tokens: PersonalAccessTokenRepository) {}

  @Get()
  @ApiDocuvateRoute({ operationId: 'listAccessTokens', summary: 'List personal access tokens' })
  async list(@Session() session: AuthSession): Promise<{ items: PersonalAccessTokenRecord[] }> {
    assertInteractive(session);
    return { items: await this.tokens.list(actorIdOf(session)) };
  }

  @Post()
  @Audited({ action: 'access-token.create' })
  @ApiDocuvateRoute({
    operationId: 'createAccessToken',
    summary: 'Create a personal access token for the API and MCP',
    description: 'The token is returned once and stored only as a hash.',
  })
  async create(
    @Session() session: AuthSession,
    @Body() body: CreateAccessTokenRequestDto
  ): Promise<{ token: string; item: PersonalAccessTokenRecord }> {
    assertInteractive(session);
    try {
      const { token, record } = await this.tokens.create(actorIdOf(session), {
        name: body.name.trim(),
        scope: body.scope,
        expiresAt: expiryOf(body),
      });
      return { token, item: record };
    } catch (err: unknown) {
      if (err instanceof PersonalAccessTokenLimitError) {
        throw new ConflictError('accessTokens.errors.limit');
      }
      throw err;
    }
  }

  @Audited({ action: 'access-token.revoke', targetType: 'access-token' })
  @Delete(':id')
  @HttpCode(204)
  @ApiDocuvateRoute({ operationId: 'revokeAccessToken', summary: 'Revoke a personal access token' })
  async revoke(@Session() session: AuthSession, @Param('id') id: string): Promise<void> {
    assertInteractive(session);
    if (!isUuid(id) || !(await this.tokens.revoke(actorIdOf(session), id))) {
      throw new NotFoundError('Access token');
    }
  }
}
