// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { AsyncLocalStorage } from 'node:async_hooks';

import pg from 'pg';

/**
 * How the database sees the person a unit of work runs for: a database role, for which an extension
 * has row-level security policies, and settings those policies read. The core has no such rules
 * itself; an extension returns this with the scope of a person (docs/extensions.md).
 */
export interface DatabaseSession {
  role: string;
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

/** Key for caches in memory: what one person may read must not be served to another. */
export function databaseSessionCacheKey(ownerId: string): string {
  const session = currentDatabaseSession();
  return session ? `${ownerId} ${session.role} ${JSON.stringify(session.settings)}` : ownerId;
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
  try {
    // set_config, because SET takes no parameters. The role comes last: it may not change the rest.
    await client.query(
      `SELECT ${[...names, 'role'].map((_, i) => `set_config($${String(2 * i + 1)}, $${String(2 * i + 2)}, false)`).join(', ')}`,
      [...names.flatMap((name) => [name, session.settings[name]]), 'role', session.role]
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
          'ROLLBACK',
          'RESET ROLE',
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
