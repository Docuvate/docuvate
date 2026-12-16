// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Controller, Delete, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { FastifyReply } from 'fastify';

import {
  type AuthenticatedRequest,
  AuthGuard,
} from '../../../shared/infrastructure/auth/auth.guard.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';
import { handleMcpPayload } from '../application/mcp-server.js';
import { InProcessApi } from '../infrastructure/in-process-api.js';

const SERVER_VERSION = process.env['DOCUVATE_VERSION'] ?? '0.1.0';

function webOrigin(): string {
  return (process.env['WEB_ORIGIN'] ?? 'http://localhost:5173').replace(/\/$/, '');
}

/**
 * Model Context Protocol endpoint (Streamable HTTP, stateless). Authenticate with a personal
 * access token: `Authorization: Bearer dvt_…`.
 */
@ApiDocuvateController('mcp')
@Controller('mcp')
@UseGuards(AuthGuard)
export class McpController {
  constructor(private readonly api: InProcessApi) {}

  @Post()
  @ApiDocuvateRoute({
    operationId: 'mcp',
    summary: 'Model Context Protocol (JSON-RPC over Streamable HTTP)',
    description:
      'Tools for searching documents, reading extracted data and, with a write token, labelling, confirming values and uploading. Authenticate with a personal access token.',
  })
  async post(@Req() req: AuthenticatedRequest, @Res() reply: FastifyReply): Promise<void> {
    const authorization = req.headers.authorization;
    if (!req.tokenScope || typeof authorization !== 'string') {
      // Cookie sessions would let any page the user visits drive the API through a model.
      await reply.status(403).send({
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32001,
          message: 'Use a personal access token (Authorization: Bearer dvt_…).',
        },
      });
      return;
    }
    const result = await handleMcpPayload(req.body, {
      api: this.api.callerFor(authorization, req.id),
      webOrigin: webOrigin(),
      canWrite: req.tokenScope === 'write',
      serverVersion: SERVER_VERSION,
    });
    if (result === null) {
      await reply.status(202).send();
      return;
    }
    await reply.status(200).header('content-type', 'application/json').send(result);
  }

  /** No server-initiated stream: clients fall back to plain request/response. */
  @Get()
  @ApiDocuvateRoute({ operationId: 'mcpStream', summary: 'Not supported (stateless server)' })
  async stream(@Res() reply: FastifyReply): Promise<void> {
    await reply.status(405).header('allow', 'POST').send();
  }

  @Delete()
  @ApiDocuvateRoute({ operationId: 'mcpEndSession', summary: 'Not supported (stateless server)' })
  async end(@Res() reply: FastifyReply): Promise<void> {
    await reply.status(405).header('allow', 'POST').send();
  }
}
