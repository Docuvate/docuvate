/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial doubles of collaborators */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { MailOAuthAppsService } from '../../src/modules/connectors/application/mail-oauth-apps.service.js';
import { MailSyncService } from '../../src/modules/connectors/application/mail-sync.service.js';
import type { ConnectorImportableItem } from '../../src/modules/connectors/domain/connector-runtime.types.js';
import { mailOAuthConfig } from '../../src/modules/connectors/infrastructure/adapters/mail/mail-oauth.config.js';
import { PgConnectorInstallationRepository } from '../../src/modules/connectors/infrastructure/pg-connector-installation.repository.js';
import { PgConnectorSyncStateRepository } from '../../src/modules/connectors/infrastructure/pg-connector-sync-state.repository.js';
import { IntakeExtensionHooks } from '../../src/shared/infrastructure/extensions/intake-extension-hooks.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import { deleteSyntheticUser, insertSyntheticUser, newIsolationUserId } from './pg-test-isolation.js';

const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

describe('mail connectors (Postgres)', () => {
  const pool = getIntegrationPool();
  const userId = newIsolationUserId();
  const installations = new PgConnectorInstallationRepository(pool);
  const state = new PgConnectorSyncStateRepository(pool);

  beforeAll(async () => {
    const client = await pool.connect();
    try {
      await insertSyntheticUser(client, { id: userId, name: 'Mail', email: `${userId}@example.test` });
    } finally {
      client.release();
    }
  });

  afterAll(async () => {
    await pool.query(`DELETE FROM connector_oauth_apps`);
    await deleteSyntheticUser(pool, userId);
    await closeIntegrationPool();
  });

  it('keeps client credentials entered in the app encrypted and uses them before the environment', async () => {
    const apps = new MailOAuthAppsService(pool);
    await apps.save('gmail', ' client-123 ', ' sekret ', userId);
    expect(mailOAuthConfig('gmail')).toMatchObject({ clientId: 'client-123', clientSecret: 'sekret' });
    const stored = await pool.query<{ client_secret_encrypted: Buffer }>(
      `SELECT client_secret_encrypted FROM connector_oauth_apps WHERE provider = 'gmail'`
    );
    expect(stored.rows[0]?.client_secret_encrypted.toString('utf8')).not.toContain('sekret');
    expect(apps.list().find((a) => a.provider === 'gmail')).toMatchObject({ configured: true, source: 'app', clientId: 'client-123' });

    // A restart loads them from the table.
    const restarted = new MailOAuthAppsService(pool);
    await apps.clear('gmail');
    expect(mailOAuthConfig('gmail')).toBeNull();
    await pool.query(
      `INSERT INTO connector_oauth_apps (provider, client_id, client_secret_encrypted, updated_by)
       SELECT 'outlook', 'out-1', client_secret_encrypted, 'x' FROM (SELECT $1::bytea AS client_secret_encrypted) s`,
      [stored.rows[0]?.client_secret_encrypted]
    );
    await restarted.onApplicationBootstrap();
    expect(mailOAuthConfig('outlook')).toMatchObject({ clientId: 'out-1', clientSecret: 'sekret' });
    await restarted.clear('outlook');
  });

  it('imports new attachments once, advances the cursor and records a failure', async () => {
    const installation = await installations.create({
      userId,
      pluginId: 'imap',
      displayName: 'Postfach',
      credentials: { host: 'h', username: 'u', password: 'p' },
    });
    const uploaded: string[] = [];
    const calls: { after?: string; since?: Date }[] = [];
    const items: ConnectorImportableItem[] = [
      { ref: 'v|1|2', title: 'a.pdf', mimeType: 'application/pdf', sizeBytes: 10, cursor: 'v|1' },
      { ref: 'v|2|', title: '', mimeType: null, sizeBytes: null, cursor: 'v|2', cursorOnly: true },
      { ref: 'v|3|2', title: 'b.pdf', mimeType: 'application/pdf', sizeBytes: 10, cursor: 'v|3' },
    ];
    const runtime = {
      resolve: () =>
        Promise.resolve({
          pluginId: 'imap',
          displayName: 'Postfach',
          credentials: { poll_interval_seconds: '60' },
          ports: {
            source: {
              listImportables: (o: { after?: string; since?: Date }) => {
                calls.push(o);
                return Promise.resolve(o.after ? [] : items);
              },
              fetchImportable: (ref: string) =>
                ref === 'v|3|2'
                  ? Promise.reject(new Error('boom'))
                  : Promise.resolve({ ref, filename: 'a.pdf', mimeType: 'application/pdf', buffer: PDF }),
            },
          },
        }),
    };
    const service = new MailSyncService(
      pool,
      runtime as never,
      { execute: (i: { filename: string }) => { uploaded.push(i.filename); return Promise.resolve({}); } } as never,
      { execute: () => Promise.resolve({ sourceConnectors: true }) } as never,
      state,
      new IntakeExtensionHooks()
    );

    await service.tick();
    expect(uploaded).toEqual(['a.pdf']);
    expect(calls[0]?.since).toBeInstanceOf(Date);
    const saved = await state.get(installation.id);
    expect(saved).toMatchObject({ cursor: 'v|3', lastErrorKey: 'connectors.mail.importFailed' });
    expect(saved?.processedRefs).toEqual(['v|1|2']);

    // Within the poll interval nothing runs; afterwards the cursor is passed on.
    await service.tick();
    expect(calls).toHaveLength(1);
    await pool.query(`UPDATE sftp_pull_sync_state SET last_run_at = now() - interval '10 minutes' WHERE installation_id = $1`, [installation.id]);
    await service.tick();
    expect(calls[1]?.after).toBe('v|3');
    expect(uploaded).toEqual(['a.pdf']);

    const listed = await state.getMany([installation.id]);
    expect(listed.get(installation.id)?.cursor).toBe('v|3');
    await installations.deleteForUser(userId, installation.id);
  });

  it('waits without leaving mail out while an extension pauses the intake', async () => {
    const installation = await installations.create({
      userId,
      pluginId: 'imap',
      displayName: 'Pause',
      credentials: { host: 'h', username: 'u', password: 'p' },
    });
    const item = (n: number): ConnectorImportableItem => ({
      ref: `v|${String(n)}|2`,
      title: '',
      mimeType: 'application/pdf',
      sizeBytes: 10,
      cursor: `v|${String(n)}`,
    });
    const runtime = {
      resolve: () =>
        Promise.resolve({
          credentials: { poll_interval_seconds: '60' },
          ports: {
            source: {
              listImportables: (o: { after?: string }) => {
                expect(o.after).toBeUndefined();
                return Promise.resolve([item(1), item(2), item(3)]);
              },
              fetchImportable: (ref: string) =>
                Promise.resolve({ ref, filename: `${ref.charAt(2)}.pdf`, mimeType: 'application/pdf', buffer: PDF }),
            },
          },
        }),
    };
    let room = 1;
    const intake = new IntakeExtensionHooks();
    intake.register({
      paused: () => Promise.resolve(room > 0 ? null : 'x.errors.full'),
      reserve: () => Promise.resolve(() => Promise.resolve()),
    });
    const uploaded: string[] = [];
    const upload = {
      execute: (i: { filename: string; connected?: boolean }) => {
        expect(i.connected).toBe(true);
        if (room === 0) return Promise.reject(new Error('x.errors.full'));
        room -= 1;
        uploaded.push(i.filename);
        return Promise.resolve({});
      },
    };
    const service = new MailSyncService(
      pool,
      runtime as never,
      upload as never,
      { execute: () => Promise.resolve({ sourceConnectors: true }) } as never,
      state,
      intake
    );
    const next = () =>
      pool.query(
        `UPDATE sftp_pull_sync_state SET last_run_at = now() - interval '10 minutes' WHERE installation_id = $1`,
        [installation.id]
      );

    await service.tick();
    expect(uploaded).toEqual(['1.pdf']);
    expect(await state.get(installation.id)).toMatchObject({ cursor: null, lastErrorKey: 'x.errors.full' });
    await next();
    await service.tick();
    expect(uploaded).toEqual(['1.pdf']);

    room = 10;
    await next();
    await service.tick();
    expect(uploaded).toEqual(['1.pdf', '2.pdf', '3.pdf']);
    expect(await state.get(installation.id)).toMatchObject({ cursor: 'v|3', lastErrorKey: null });
    await installations.deleteForUser(userId, installation.id);
  });
});
