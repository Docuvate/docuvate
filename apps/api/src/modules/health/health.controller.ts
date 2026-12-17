// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Controller, Get, Inject, Logger, NotFoundException, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import * as Minio from 'minio';
import pg from 'pg';

import { Public } from '../../shared/infrastructure/auth/public.decorator.js';
import { PG_POOL } from '../../shared/infrastructure/database/tokens.js';
import { secondsSinceLastScrape } from '../../shared/infrastructure/observability/metrics.js';
import { createMinioClientOptionsFromEnv } from '../../shared/infrastructure/storage/minio-client.config.js';
import { createValkeyConnection } from '../../shared/infrastructure/valkey/valkey-connection.js';
import { fetchWorkerDependency } from '../../shared/infrastructure/worker/worker-dependency-fetch.js';
import {
  HealthResponseDto,
  ReadinessResponseDto,
} from '../../shared/presentation/dtos/health.dto.js';
import { DatabaseMigrationReadinessService } from './database-migration-readiness.service.js';

@ApiExcludeController()
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(
    @Inject(PG_POOL) private readonly pool: pg.Pool,
    @Inject(DatabaseMigrationReadinessService)
    private readonly migrationReadiness: DatabaseMigrationReadinessService
  ) {}

  @Public()
  @Get()
  health(): HealthResponseDto {
    return { status: 'ok' };
  }

  /**
   * Dead man's switch for an external uptime check: answers 503 when the metrics endpoint has not been
   * scraped recently, i.e. when in-cluster monitoring (and with it alerting) has stopped. Only enabled
   * when MONITORING_HEARTBEAT_MAX_AGE_SECONDS is set.
   */
  @Public()
  @Get('monitoring')
  monitoring(@Res({ passthrough: true }) reply: FastifyReply): {
    status: 'ok' | 'stale';
    lastScrapeSecondsAgo: number | null;
  } {
    const maxAge = Number(process.env['MONITORING_HEARTBEAT_MAX_AGE_SECONDS'] ?? '');
    if (!Number.isFinite(maxAge) || maxAge <= 0) throw new NotFoundException();
    const age = secondsSinceLastScrape();
    const fresh = age !== null && age <= maxAge;
    if (!fresh) void reply.status(503);
    return { status: fresh ? 'ok' : 'stale', lastScrapeSecondsAgo: age };
  }

  @Public()
  @Get('ready')
  async ready(): Promise<ReadinessResponseDto> {
    const checks: Record<string, string> = {};

    try {
      await this.pool.query('SELECT 1');
      checks.postgres = 'ok';
    } catch {
      checks.postgres = 'fail';
    }

    try {
      const redis = createValkeyConnection();
      await redis.ping();
      await redis.quit();
      checks.valkey = 'ok';
    } catch {
      checks.valkey = 'fail';
    }

    const workerUrl = process.env['WORKER_URL'];
    if (workerUrl) {
      try {
        const response = await fetchWorkerDependency(workerUrl, '/health');
        checks.worker = response?.ok ? 'ok' : 'fail';
      } catch {
        checks.worker = 'fail';
      }
    }

    try {
      const client = new Minio.Client(createMinioClientOptionsFromEnv());
      await client.bucketExists(process.env['MINIO_BUCKET'] ?? 'documents');
      checks.minio = 'ok';
    } catch {
      checks.minio = 'fail';
    }

    try {
      const pending = await this.migrationReadiness.listPendingMigrationNames();
      if (pending.length > 0) {
        checks.migrations = 'fail';
        this.logger.error(
          `Readiness: pending database migrations (${String(pending.length)}): ${pending.join(', ')}`
        );
      } else {
        checks.migrations = 'ok';
      }
    } catch (err: unknown) {
      checks.migrations = 'fail';
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`Readiness: could not verify database migrations: ${message}`);
    }

    const healthy = Object.values(checks).every((v) => v === 'ok');
    return { status: healthy ? 'ready' : 'degraded', checks };
  }
}
