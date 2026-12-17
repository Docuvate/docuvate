// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { AuditEventListDto } from '@docuvate/contracts';
import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsISO8601, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import type pg from 'pg';

import { listAuditEvents } from '../../../shared/infrastructure/audit/audit-log.js';
import { AdminGuard } from '../../../shared/infrastructure/auth/admin.guard.js';
import { AuthGuard } from '../../../shared/infrastructure/auth/auth.guard.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import {
  ApiDocuvateController,
  ApiDocuvateRoute,
} from '../../../shared/presentation/swagger/openapi-decorators.js';

class ListAuditEventsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;

  @IsOptional()
  @IsISO8601()
  before?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  actorId?: string;
}

@ApiDocuvateController('admin')
@Controller('admin/audit-events')
@UseGuards(AuthGuard)
export class AuditEventsController {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  @Get()
  @UseGuards(AdminGuard)
  @ApiDocuvateRoute({
    operationId: 'listAuditEvents',
    summary: 'Audit log: administration, access tokens and sign-ins (newest first)',
  })
  async list(@Query() query: ListAuditEventsQueryDto): Promise<AuditEventListDto> {
    const limit = query.limit ?? 50;
    const items = await listAuditEvents(this.pool, {
      limit,
      before: query.before ?? null,
      actorId: query.actorId ?? null,
    });
    const last = items.at(-1);
    return { items, nextBefore: items.length === limit && last ? last.occurredAt : null };
  }
}
