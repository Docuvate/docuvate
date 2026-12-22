// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';

import { AutomationsModule } from '../automations/automations.module.js';
import { InProcessApi } from './infrastructure/in-process-api.js';
import { AccessTokensController } from './presentation/access-tokens.controller.js';
import { McpController } from './presentation/mcp.controller.js';

/** Personal access tokens and the MCP endpoint that uses them. */
@Module({
  imports: [AutomationsModule],
  controllers: [AccessTokensController, McpController],
  providers: [InProcessApi],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class ApiAccessModule {}
