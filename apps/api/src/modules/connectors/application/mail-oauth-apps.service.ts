// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import type pg from 'pg';

import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import {
  mailOAuthSetupStatus,
  setMailOAuthAppCredentials,
} from '../infrastructure/adapters/mail/mail-oauth.config.js';
import {
  decryptConnectorCredentials,
  encryptConnectorCredentials,
} from '../infrastructure/connector-secrets.codec.js';

export type MailOAuthProvider = 'gmail' | 'outlook';
const PROVIDERS: readonly MailOAuthProvider[] = ['gmail', 'outlook'];

interface MailOAuthAppRow {
  provider: MailOAuthProvider;
  client_id: string;
  client_secret_encrypted: Buffer;
}

export interface MailOAuthAppStatus {
  provider: MailOAuthProvider;
  configured: boolean;
  source: 'app' | 'env' | null;
  clientId: string | null;
  redirectUri: string;
  missingEnvVars: string[];
}

/**
 * Google and Microsoft client credentials for the mail connectors. An administrator can enter them in the
 * app (stored encrypted); the environment variables keep working and are used when nothing was entered.
 */
@Injectable()
export class MailOAuthAppsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(MailOAuthAppsService.name);
  private readonly clientIds = new Map<MailOAuthProvider, string>();

  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      const { rows } = await this.pool.query<MailOAuthAppRow>(
        `SELECT provider, client_id, client_secret_encrypted FROM connector_oauth_apps`
      );
      for (const row of rows) this.apply(row);
    } catch (error) {
      // The table arrives with a migration; before it ran the environment variables still work.
      this.logger.warn(`Mail OAuth apps not loaded: ${String(error)}`);
    }
  }

  private apply(row: MailOAuthAppRow): void {
    const secret = decryptConnectorCredentials(row.client_secret_encrypted).client_secret;
    if (!secret) return;
    this.clientIds.set(row.provider, row.client_id);
    setMailOAuthAppCredentials(row.provider, { clientId: row.client_id, clientSecret: secret });
  }

  list(): MailOAuthAppStatus[] {
    return PROVIDERS.map((provider) => {
      const status = mailOAuthSetupStatus(provider);
      return {
        provider,
        configured: status.configured,
        source: status.source,
        clientId: this.clientIds.get(provider) ?? null,
        redirectUri: status.redirectUri,
        missingEnvVars: status.missingEnvVars,
      };
    });
  }

  async save(
    provider: MailOAuthProvider,
    clientId: string,
    clientSecret: string,
    userId: string
  ): Promise<void> {
    const id = clientId.trim();
    const secret = clientSecret.trim();
    await this.pool.query(
      `INSERT INTO connector_oauth_apps (provider, client_id, client_secret_encrypted, updated_by)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (provider) DO UPDATE SET client_id = EXCLUDED.client_id,
         client_secret_encrypted = EXCLUDED.client_secret_encrypted,
         updated_by = EXCLUDED.updated_by, updated_at = now()`,
      [provider, id, encryptConnectorCredentials({ client_secret: secret }), userId]
    );
    this.clientIds.set(provider, id);
    setMailOAuthAppCredentials(provider, { clientId: id, clientSecret: secret });
  }

  async clear(provider: MailOAuthProvider): Promise<void> {
    await this.pool.query(`DELETE FROM connector_oauth_apps WHERE provider = $1`, [provider]);
    this.clientIds.delete(provider);
    setMailOAuthAppCredentials(provider, null);
  }
}
