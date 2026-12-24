// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { AdminGuard } from '../../../shared/infrastructure/auth/admin.guard.js';
import {
  actorIdOf,
  AuthGuard,
  type AuthSession,
  Session,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import { getAuth } from '../../../shared/infrastructure/auth/better-auth-runtime.js';
import { Public } from '../../../shared/infrastructure/auth/public.decorator.js';
import {
  MailOAuthAppProviderParamDto,
  SaveMailOAuthAppRequestDto,
  StartMailOAuthRequestDto,
} from '../../../shared/presentation/dtos/connector-actions.dto.js';
import { ConnectorPluginIdParamDto } from '../../../shared/presentation/dtos/connectors.dto.js';
import {
  ApiDocuvatePublicRoute,
  ApiDocuvateRoute,
  ApiDocuvateTaggedController,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { ApiDocuvateAuth } from '../../../shared/presentation/swagger/openapi-security.js';
import {
  CompleteMailOAuthUseCase,
  StartMailOAuthUseCase,
} from '../application/mail-oauth.use-cases.js';
import { MailOAuthAppsService } from '../application/mail-oauth-apps.service.js';
import { ConnectorOAuthCallbackGuard } from './connector-oauth-callback.guard.js';

function webConnectorsUrl(query: Record<string, string>): string {
  const origin = (process.env['WEB_ORIGIN'] ?? 'http://localhost:5173').replace(/\/$/, '');
  const params = new URLSearchParams(query);
  return `${origin}/connectors?${params.toString()}`;
}

@ApiDocuvateTaggedController('connectors')
@Controller('connectors/oauth')
export class ConnectorsOAuthController {
  constructor(
    private readonly startOAuth: StartMailOAuthUseCase,
    private readonly completeOAuth: CompleteMailOAuthUseCase,
    private readonly apps: MailOAuthAppsService
  ) {}

  @Get('apps')
  @UseGuards(AuthGuard, AdminGuard)
  @ApiDocuvateAuth()
  @ApiDocuvateRoute({
    operationId: 'listMailOAuthApps',
    summary: 'Google and Microsoft client credentials of the mail connectors (administrators)',
  })
  listApps() {
    return { apps: this.apps.list() };
  }

  @Put('apps/:provider')
  @HttpCode(204)
  @UseGuards(AuthGuard, AdminGuard)
  @ApiDocuvateAuth()
  @ApiDocuvateRoute({
    operationId: 'saveMailOAuthApp',
    summary: 'Store the client credentials of Google or Microsoft (administrators)',
  })
  async saveApp(
    @Session() session: AuthSession,
    @Param() params: MailOAuthAppProviderParamDto,
    @Body() body: SaveMailOAuthAppRequestDto
  ): Promise<void> {
    await this.apps.save(params.provider, body.clientId, body.clientSecret, actorIdOf(session));
  }

  @Delete('apps/:provider')
  @HttpCode(204)
  @UseGuards(AuthGuard, AdminGuard)
  @ApiDocuvateAuth()
  @ApiDocuvateRoute({
    operationId: 'deleteMailOAuthApp',
    summary: 'Remove client credentials entered in the app (administrators)',
  })
  async deleteApp(@Param() params: MailOAuthAppProviderParamDto): Promise<void> {
    await this.apps.clear(params.provider);
  }

  @Post(':pluginId/start')
  @UseGuards(AuthGuard)
  @ApiDocuvateAuth()
  @ApiDocuvateRoute({
    operationId: 'startConnectorOAuth',
    summary: 'Start OAuth for connector plugin',
  })
  start(
    @Session() session: AuthSession,
    @Param() params: ConnectorPluginIdParamDto,
    @Body() body: StartMailOAuthRequestDto
  ) {
    const pluginId = params.pluginId;
    if (pluginId !== 'gmail' && pluginId !== 'outlook') {
      return { authorizationUrl: null };
    }
    return this.startOAuth.execute({
      pluginId,
      userId: session.user.id,
      actorId: actorIdOf(session),
      displayName: body.displayName,
      accountHint: body.accountHint,
      settings: body.settings,
    });
  }

  @Public()
  @Get('callback')
  @UseGuards(ConnectorOAuthCallbackGuard)
  @ApiDocuvatePublicRoute({
    operationId: 'connectorOAuthCallback',
    summary: 'OAuth callback (browser redirect)',
  })
  async callback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply
  ): Promise<void> {
    if (error || !code || !state) {
      await reply.redirect(webConnectorsUrl({ oauth: 'error' }), 302);
      return;
    }
    try {
      const session = await getAuth().api.getSession({ headers: fromNodeHeaders(req.headers) });
      const result = await this.completeOAuth.execute({
        code,
        state,
        actorId: session?.user.id ?? null,
      });
      await reply.redirect(
        webConnectorsUrl({
          oauth: 'success',
          pluginId: result.pluginId,
        }),
        302
      );
    } catch {
      await reply.redirect(webConnectorsUrl({ oauth: 'error' }), 302);
    }
  }
}
