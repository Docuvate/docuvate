// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import type pg from 'pg';

import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { IntakeExtensionHooks } from '../../../shared/infrastructure/extensions/intake-extension-hooks.js';
import { runWithTenant } from '../../../shared/infrastructure/tenant-context.js';
import { UploadDocumentUseCase } from '../../documents/application/upload-document.use-case.js';
import { ResolveFeatureFlagsUseCase } from '../../feature-flags/application/resolve-feature-flags.use-case.js';
import { validateScanFile } from '../../sftp-ingress/domain/scan-file-validation.js';
import { imapFailureKey } from '../infrastructure/adapters/mail/imap-mail.connector.js';
import { readConnectorConfigString } from '../infrastructure/adapters/shared/connector-config-string.js';
import { PgConnectorSyncStateRepository } from '../infrastructure/pg-connector-sync-state.repository.js';
import { ConnectorRuntimeResolver } from './connector-runtime.resolver.js';

interface MailInstallationRow {
  id: string;
  user_id: string;
  plugin_id: 'gmail' | 'outlook' | 'imap';
  created_at: Date;
}

/** Messages looked at per run and mailbox; a backlog is worked off over several runs. */
const MESSAGES_PER_RUN = 25;
const DEFAULT_POLL_SECONDS = 300;

/**
 * Pulls new attachments from connected mailboxes (Google Mail, Outlook, IMAP) into the owner's workspace.
 * Only mail received after the account was connected is read, unless the account names an earlier start
 * date. Messages are never changed or deleted in the mailbox.
 */
@Injectable()
export class MailSyncService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MailSyncService.name);
  private timer: ReturnType<typeof setInterval> | null = null;
  private running = false;

  constructor(
    @Inject(PG_POOL) private readonly pool: pg.Pool,
    private readonly runtime: ConnectorRuntimeResolver,
    private readonly uploadDocument: UploadDocumentUseCase,
    private readonly resolveFeatureFlags: ResolveFeatureFlagsUseCase,
    private readonly state: PgConnectorSyncStateRepository,
    private readonly intake: IntakeExtensionHooks
  ) {}

  onApplicationBootstrap(): void {
    const intervalMs = Number(process.env['DOCUVATE_MAIL_SYNC_INTERVAL_MS'] ?? 60_000);
    if (intervalMs <= 0) return;
    const run = () => {
      void this.tick().catch((err: unknown) => {
        this.logger.warn(`Mail sync tick failed: ${String(err)}`);
      });
    };
    this.timer = setInterval(run, intervalMs);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const { rows } = await this.pool.query<MailInstallationRow>(
        `SELECT id, user_id, plugin_id, created_at
         FROM connector_installations
         WHERE plugin_id IN ('gmail', 'outlook', 'imap') AND enabled = true`
      );
      for (const row of rows) {
        try {
          await this.syncInstallation(row);
        } catch (err) {
          this.logger.warn(`Mail sync failed for installation ${row.id}: ${describeFailure(err)}`);
          await this.state.saveFailure(row.id, failureKey(row.plugin_id, err));
        }
      }
    } finally {
      this.running = false;
    }
  }

  private async syncInstallation(row: MailInstallationRow): Promise<void> {
    const flags = await this.resolveFeatureFlags.execute(row.user_id);
    if (!flags.sourceConnectors) return;
    const previous = await this.state.get(row.id);
    const resolved = await this.runtime.resolve(row.user_id, row.id);
    const pollSeconds = Number(
      readConnectorConfigString(resolved.credentials, 'poll_interval_seconds') ||
        DEFAULT_POLL_SECONDS
    );
    const pollMs =
      Math.max(60, Number.isFinite(pollSeconds) ? pollSeconds : DEFAULT_POLL_SECONDS) * 1000;
    if (previous?.lastRunAt && Date.now() - previous.lastRunAt.getTime() < pollMs) return;
    const source = resolved.ports.source;
    if (!source) return;
    const waiting = await this.intake.paused(row.user_id);
    if (waiting) {
      await this.state.saveFailure(row.id, waiting);
      return;
    }

    const lock = advisoryKey(row.id);
    const locked = await this.pool.query<{ locked: boolean }>(
      `SELECT pg_try_advisory_lock($1, $2) AS locked`,
      [lock.high, lock.low]
    );
    if (!locked.rows[0]?.locked) return;
    try {
      await runWithTenant(row.user_id, async () => {
        const startDate = readConnectorConfigString(resolved.credentials, 'import_since');
        const since =
          startDate && !Number.isNaN(Date.parse(startDate)) ? new Date(startDate) : row.created_at;
        const items = await source.listImportables({
          limit: MESSAGES_PER_RUN,
          since,
          after: previous?.cursor ?? undefined,
        });
        const folderId =
          readConnectorConfigString(resolved.credentials, 'target_folder_id') || null;
        const labelIds = readConnectorConfigString(resolved.credentials, 'label_ids')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const maxBytes = Number(process.env['DOCUVATE_MAIL_IMPORT_MAX_BYTES'] ?? 26_214_400);
        const processed = new Set(previous?.processedRefs ?? []);
        let cursor: string | null = null;
        let failures = 0;
        let paused: string | null = null;
        for (const item of items) {
          if (item.cursor) cursor = item.cursor;
          if (item.cursorOnly || processed.has(item.ref)) continue;
          try {
            const blob = await source.fetchImportable(item.ref);
            const validation = validateScanFile(blob.filename, blob.buffer, maxBytes);
            if (!validation.ok) {
              // Signature images, calendar files and the like: nothing a person asked for.
              processed.add(item.ref);
              continue;
            }
            await this.uploadDocument.execute({
              userId: row.user_id,
              filename: validation.filename,
              mimeType: validation.mimeType,
              buffer: blob.buffer,
              folderId,
              tagIds: labelIds.length > 0 ? labelIds : undefined,
              connected: true,
            });
            processed.add(item.ref);
          } catch (err) {
            paused = await this.intake.paused(row.user_id);
            if (paused) break;
            failures += 1;
            this.logger.warn(
              `Mail attachment import failed for ${row.id}: ${describeFailure(err)}`
            );
          }
        }
        await this.state.saveProgress(row.id, {
          // The next run begins at the same place, so that nothing is left out.
          cursor: paused ? null : cursor,
          processedRefs: [...processed],
          errorKey: paused ?? (failures > 0 ? 'connectors.mail.importFailed' : null),
        });
      });
    } finally {
      await this.pool.query(`SELECT pg_advisory_unlock($1, $2)`, [lock.high, lock.low]);
    }
  }
}

function failureKey(pluginId: MailInstallationRow['plugin_id'], error: unknown): string {
  if (pluginId === 'imap') return imapFailureKey(error);
  return 'connectors.mail.syncFailed';
}

/** A log line without credentials: the error class and message only. */
function describeFailure(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

function advisoryKey(installationId: string): { high: number; low: number } {
  const hex = installationId.replace(/-/g, '');
  return {
    high: Number.parseInt(hex.slice(0, 8), 16) | 0,
    low: Number.parseInt(hex.slice(8, 16), 16) | 0,
  };
}
