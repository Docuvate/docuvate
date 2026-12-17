// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import type { FastifyRequest } from 'fastify';

import { Public } from '../../shared/infrastructure/auth/public.decorator.js';
import { reportClientError } from '../../shared/infrastructure/observability/error-reporting.js';
import { clientErrors } from '../../shared/infrastructure/observability/metrics.js';

class ClientErrorReportDto {
  @IsString()
  @MaxLength(500)
  message!: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  stack?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  url?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  release?: string;
}

const PER_CLIENT_PER_MINUTE = 10;
const GLOBAL_PER_MINUTE = 300;

/** Small fixed-window limiter; reports are best effort, so dropping excess ones is fine. */
class ReportBudget {
  private windowStart = 0;
  private total = 0;
  private readonly perClient = new Map<string, number>();

  take(client: string, now = Date.now()): boolean {
    if (now - this.windowStart >= 60_000) {
      this.windowStart = now;
      this.total = 0;
      this.perClient.clear();
    }
    const used = this.perClient.get(client) ?? 0;
    if (used >= PER_CLIENT_PER_MINUTE || this.total >= GLOBAL_PER_MINUTE) return false;
    this.perClient.set(client, used + 1);
    this.total += 1;
    return true;
  }
}

/** Uncaught errors from the web app, forwarded to error tracking (if configured) and counted. */
@ApiExcludeController()
@Controller('client-errors')
export class ClientErrorsController {
  private readonly budget = new ReportBudget();

  @Public()
  @Post()
  @HttpCode(204)
  report(@Req() req: FastifyRequest, @Body() body: ClientErrorReportDto): void {
    if (!this.budget.take(req.ip)) return;
    clientErrors.inc();
    reportClientError(body);
  }
}
