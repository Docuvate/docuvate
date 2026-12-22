// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { MlArtifactDto, MlImplementationDto } from '@docuvate/contracts';
import { Injectable, Logger } from '@nestjs/common';

import { isRecord, parseString } from '../../../shared/domain/row-parse.js';
import { workerSecret } from '../../../shared/infrastructure/crypto/runtime-secrets.js';
import { workerApiUrl } from '../../../shared/infrastructure/worker/worker-api-path.js';
import type { MlWorkerCatalog } from '../domain/ml-pipeline.js';

const CATALOG_TIMEOUT_MS = 5_000;

function list(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function artifact(row: Record<string, unknown>): MlArtifactDto {
  return {
    artifactId: parseString(row.artifactId),
    digest: parseString(row.digest),
    licenseCommercialUse: parseString(row.licenseCommercialUse),
    releaseStatus: parseString(row.releaseStatus),
    calibrated: row.calibrated === true,
    fixture: row.fixture === true,
  };
}

function parseWorkerCatalog(raw: unknown): MlWorkerCatalog | null {
  if (!isRecord(raw) || !parseString(raw.encoderSpaceId)) return null;
  return {
    encoderSpaceId: parseString(raw.encoderSpaceId),
    schemaFieldRankers: list(raw.schemaFieldRankers).map((row): MlImplementationDto => ({
      implementationId: parseString(row.implementationId),
      revision: parseString(row.revision),
      needsArtifact: row.needsArtifact === true,
      artifacts: list(row.artifacts).map(artifact),
    })),
    brokenArtifacts: list(raw.brokenArtifacts).map((row) => ({
      artifactId: parseString(row.artifactId),
      reason: parseString(row.reason),
    })),
  };
}

@Injectable()
export class WorkerMlCatalogClient {
  private readonly logger = new Logger(WorkerMlCatalogClient.name);

  /** Null when the worker is unreachable or too old; callers then allow Legacy only. */
  async fetch(): Promise<MlWorkerCatalog | null> {
    try {
      const base = process.env['WORKER_URL'] ?? 'http://localhost:8000';
      const response = await fetch(workerApiUrl(base, '/ml/catalog'), {
        headers: { 'X-Worker-Secret': workerSecret() },
        signal: AbortSignal.timeout(CATALOG_TIMEOUT_MS),
      });
      return response.ok ? parseWorkerCatalog(await response.json()) : null;
    } catch (error: unknown) {
      this.logger.warn(
        `ML catalog unavailable: ${error instanceof Error ? error.message : 'error'}`
      );
      return null;
    }
  }
}
