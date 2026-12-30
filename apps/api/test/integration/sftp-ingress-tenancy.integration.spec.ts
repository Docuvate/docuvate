// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type pg from 'pg';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { PgFolderRepository } from '../../src/modules/folders/infrastructure/pg-folder.repository.js';
import {
  AuthenticateSftpIngressAccountUseCase,
  CreateSftpIngressAccountUseCase,
} from '../../src/modules/sftp-ingress/application/sftp-ingress.use-cases.js';
import {
  PgSftpIngressAccountRepository,
  PgSftpIngressEventRepository,
} from '../../src/modules/sftp-ingress/infrastructure/pg-sftp-ingress.repository.js';
import { PgTaxonomyRepository } from '../../src/modules/taxonomy/infrastructure/pg-taxonomy.repository.js';
import { IntakeExtensionHooks } from '../../src/shared/infrastructure/extensions/intake-extension-hooks.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';

describe('SFTP ingress in a multi-tenant installation', () => {
  let pool: pg.Pool;
  let accounts: PgSftpIngressAccountRepository;
  let create: CreateSftpIngressAccountUseCase;

  beforeAll(async () => {
    pool = getIntegrationPool();
    for (const id of ['sftp-tenant-a', 'sftp-tenant-b']) {
      await pool.query(
        `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
         VALUES ($1, $1, $1 || '@example.com', true, now(), now()) ON CONFLICT (id) DO NOTHING`,
        [id]
      );
    }
    accounts = new PgSftpIngressAccountRepository(pool);
    create = new CreateSftpIngressAccountUseCase(
      accounts,
      new PgFolderRepository(pool),
      new PgTaxonomyRepository(pool)
    );
  });

  afterEach(() => {
    delete process.env['DOCUVATE_MULTI_TENANT'];
  });

  afterAll(async () => {
    await pool.query(`DELETE FROM "user" WHERE id IN ('sftp-tenant-a', 'sftp-tenant-b')`);
    await closeIntegrationPool();
  });

  it('never reveals the usernames of other tenants and keeps credentials apart', async () => {
    process.env['DOCUVATE_MULTI_TENANT'] = 'true';
    const a = await create.execute('sftp-tenant-a', {
      displayName: 'Scanner A',
      username: 'office',
    });
    const b = await create.execute('sftp-tenant-b', {
      displayName: 'Scanner B',
      username: 'office',
    });
    expect(a.account.username).toMatch(/^office-[0-9a-f]{6}$/);
    expect(b.account.username).toMatch(/^office-[0-9a-f]{6}$/);
    expect(a.account.username).not.toBe(b.account.username);

    const intake = new IntakeExtensionHooks();
    const auth = new AuthenticateSftpIngressAccountUseCase(accounts, intake);
    const ok = await auth.execute({
      username: a.account.username,
      password: a.passwordPlain ?? '',
    });
    expect(ok.userId).toBe('sftp-tenant-a');
    await expect(
      auth.execute({ username: a.account.username, password: b.passwordPlain ?? '' })
    ).rejects.toThrow();
    // While its sources wait, a scanner is turned away instead of losing its scans.
    intake.register({
      paused: (userId) => Promise.resolve(userId === 'sftp-tenant-a' ? 'x.errors.full' : null),
      reserve: () => Promise.resolve(() => Promise.resolve()),
    });
    await expect(
      auth.execute({ username: a.account.username, password: a.passwordPlain ?? '' })
    ).rejects.toThrow('x.errors.full');
    // A tenant only sees its own accounts.
    expect((await accounts.listForUser('sftp-tenant-b')).map((x) => x.id)).toEqual([b.account.id]);
  });

  it('generated usernames carry nothing derived from the tenant', async () => {
    const one = await create.execute('sftp-tenant-a', { displayName: 'One' });
    const two = await create.execute('sftp-tenant-a', { displayName: 'Two' });
    expect(one.account.username).toMatch(/^scan-[0-9a-f]{10}$/);
    expect(one.account.username).not.toBe(two.account.username);
  });

  it('counts the ingest events of one account for the daily limit', async () => {
    const events = new PgSftpIngressEventRepository(pool);
    const { account } = await create.execute('sftp-tenant-b', { displayName: 'Counter' });
    const since = new Date(Date.now() - 60_000);
    expect(await events.countForAccountSince(account.id, since)).toBe(0);
    for (const filename of ['a.pdf', 'b.pdf']) {
      await events.create({
        accountId: account.id,
        userId: 'sftp-tenant-b',
        filename,
        remotePath: null,
        status: 'rejected',
      });
    }
    expect(await events.countForAccountSince(account.id, since)).toBe(2);
    expect(await events.countForAccountSince(account.id, new Date(Date.now() + 60_000))).toBe(0);
  });
});
