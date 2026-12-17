// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  Global,
  Inject,
  Injectable,
  Module,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import type pg from 'pg';

import { PG_POOL } from '../database/tokens.js';
import { AuditInterceptor } from './audit.interceptor.js';
import { pruneAuditEvents } from './audit-log.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Keeps DOCUVATE_AUDIT_RETENTION_DAYS (default 400) of audit events; checks once a day. */
@Injectable()
class AuditRetention implements OnModuleInit, OnModuleDestroy {
  private timer: NodeJS.Timeout | undefined;

  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  onModuleInit(): void {
    const days = Number(process.env['DOCUVATE_AUDIT_RETENTION_DAYS'] ?? 400);
    if (!Number.isFinite(days) || days <= 0) return;
    this.timer = setInterval(() => {
      pruneAuditEvents(this.pool, days).catch((error: unknown) => {
        console.error('audit retention failed', error);
      });
    }, DAY_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }
}

@Global()
@Module({
  providers: [AuditRetention, { provide: APP_INTERCEPTOR, useClass: AuditInterceptor }],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class AuditModule {}
