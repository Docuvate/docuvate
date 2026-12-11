import { writeFileSync } from 'node:fs';

import pg from 'pg';

import { startPostgresContainer } from '../../../../packages/testing/src/containers/index.js';

const ENV_FILE = '/tmp/docuvate-integration-env.json';

/** Role the API and migrations run as during integration tests. */
const APP_ROLE = 'docuvate_app';
const APP_ROLE_PASSWORD = 'docuvate_app_integration';

/**
 * Production (CloudNativePG) runs the API as a plain database owner: no SUPERUSER and no
 * BYPASSRLS, so FORCE ROW LEVEL SECURITY applies to every query. Integration tests run the
 * same way; a query on an RLS table without `app.tenant_id` then fails the suite instead of
 * passing silently as it would under the container's superuser.
 */
async function createAppRole(superuserUrl: string): Promise<string> {
  const url = new URL(superuserUrl);
  const database = decodeURIComponent(url.pathname.replace(/^\//, ''));
  const client = new pg.Client({ connectionString: superuserUrl });
  await client.connect();
  try {
    await client.query(
      `DO $$ BEGIN
         IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${APP_ROLE}') THEN
           CREATE ROLE ${APP_ROLE} LOGIN CREATEROLE NOSUPERUSER NOBYPASSRLS
             PASSWORD '${APP_ROLE_PASSWORD}';
         END IF;
       END $$`
    );
    await client.query(`ALTER DATABASE "${database.replaceAll('"', '""')}" OWNER TO ${APP_ROLE}`);
    await client.query(`ALTER SCHEMA public OWNER TO ${APP_ROLE}`);
  } finally {
    await client.end();
  }
  url.username = APP_ROLE;
  url.password = APP_ROLE_PASSWORD;
  return url.toString();
}

export default async function globalSetup(): Promise<() => Promise<void>> {
  // DOCUVATE_INTEGRATION_POSTGRES_URL: superuser URL of an existing, empty database
  // (for environments without Docker). Otherwise a throwaway container is started.
  const external = process.env.DOCUVATE_INTEGRATION_POSTGRES_URL;
  const postgres = external
    ? { url: external, stop: () => Promise.resolve() }
    : await startPostgresContainer();
  const databaseUrl = await createAppRole(postgres.url);
  process.env.DATABASE_URL = databaseUrl;
  const { runDatabaseMigrations } =
    await import('../../src/shared/infrastructure/database/run-database-migrations.js');
  await runDatabaseMigrations();
  writeFileSync(
    ENV_FILE,
    JSON.stringify({
      databaseUrl,
      superuserDatabaseUrl: postgres.url,
    }),
    'utf8'
  );
  return async () => {
    await postgres.stop();
  };
}
