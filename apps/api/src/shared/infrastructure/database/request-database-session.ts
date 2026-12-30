// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { AsyncLocalStorage } from 'node:async_hooks';

import pg from 'pg';

/**
 * How the database sees the person a unit of work runs for: settings that row-level security reads
 * and, from an extension, a database role with policies of its own (docs/extensions.md). The core
 * itself sets `app.tenant_id` only, see `tenantSession`.
 */
export interface DatabaseSession {
  role?: string;
  settings: Readonly<Record<string, string>>;
}

const storage = new AsyncLocalStorage<DatabaseSession | null>();

/** Runs `run` with every query of the pool made as `session`; null means without restrictions. */
export function runWithDatabaseSession<T>(session: DatabaseSession | null, run: () => T): T {
  return storage.run(session, run);
}

function currentDatabaseSession(): DatabaseSession | null {
  return storage.getStore() ?? null;
}

/** Rows of other tenants do not exist for these queries (migration TenantRowSecurity). */
export function tenantSession(tenantId: string): DatabaseSession {
  return { settings: { 'app.tenant_id': tenantId } };
}

/** Key for caches in memory: what one person may read must not be served to another. */
export function databaseSessionCacheKey(ownerId: string): string {
  const session = currentDatabaseSession();
  return session?.role ? `${ownerId} ${session.role} ${JSON.stringify(session.settings)}` : ownerId;
}

type Release = pg.PoolClient['release'];
type ConnectCallback = (
  err: Error | undefined,
  client: pg.PoolClient | undefined,
  done: Release
) => void;

const noRelease: Release = () => undefined;

async function enter(client: pg.PoolClient, session: DatabaseSession): Promise<void> {
  const release = client.release.bind(client);
  const names = Object.keys(session.settings);
  const wanted = Object.entries(session.settings);
  if (session.role) wanted.push(['role', session.role]);
  try {
    // set_config, because SET takes no parameters. The role comes last: it may not change the rest.
    await client.query(
      `SELECT ${wanted.map((_, i) => `set_config($${String(2 * i + 1)}, $${String(2 * i + 2)}, false)`).join(', ')}`,
      wanted.flat()
    );
  } catch (error: unknown) {
    release(true);
    throw error;
  }
  client.release = (err) => {
    client.release = release;
    if (err) {
      release(err);
      return;
    }
    // A connection that cannot be reset is closed and never handed to someone else.
    client
      .query(
        [
          // Only inside a transaction: elsewhere PostgreSQL writes a warning to its log.
          ...(client.getTransactionStatus() === 'I' ? [] : ['ROLLBACK']),
          ...(session.role ? ['RESET ROLE'] : []),
          ...names.map((name) => `RESET ${pg.escapeIdentifier(name)}`),
        ].join('; ')
      )
      .then(
        () => {
          release();
        },
        () => {
          release(true);
        }
      );
  };
}

/** `pg.Pool` whose connections act as the current `DatabaseSession`. `query()` goes through `connect()`. */
export class SessionPool extends pg.Pool {
  override connect(): Promise<pg.PoolClient>;
  override connect(callback: ConnectCallback): void;
  override connect(callback?: ConnectCallback): Promise<pg.PoolClient> | undefined {
    const session = currentDatabaseSession();
    if (!session) {
      if (!callback) return super.connect();
      super.connect(callback);
      return undefined;
    }
    const connected = super.connect().then(async (client) => {
      await enter(client, session);
      return client;
    });
    if (!callback) return connected;
    connected.then(
      (client) => {
        callback(undefined, client, client.release.bind(client));
      },
      (error: unknown) => {
        callback(error instanceof Error ? error : new Error(String(error)), undefined, noRelease);
      }
    );
    return undefined;
  }
}
