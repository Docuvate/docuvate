// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Boot the built API's extension host with the built sample extension, the way the API
 * image runs it, and call the sample's routes. Uses a stub pg pool, so no database runs.
 *
 * Needs: pnpm --filter @docuvate/api build && pnpm --filter @docuvate/extension-sample build
 */
'use strict';

const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { join, resolve } = require('node:path');

const apiRoot = resolve(__dirname, '../../../apps/api');
const apiDist = join(apiRoot, 'dist');
const fromApi = createRequire(join(apiRoot, 'package.json'));
const sampleEntry = resolve(__dirname, '../api/dist/index.js');

const SERVICE_KEY = 'extension-sample-check-key';
const USER_ID = 'extension-sample-user';
process.env.DOCUVATE_SERVICE_API_KEYS = JSON.stringify([
  { keyId: 'extension-sample', secret: SERVICE_KEY, tenantUserId: USER_ID },
]);

require(fromApi.resolve('reflect-metadata'));
const { Global, Module } = fromApi('@nestjs/common');
const { NestFactory } = fromApi('@nestjs/core');
const { FastifyAdapter } = fromApi('@nestjs/platform-fastify');
const { AuthModule } = require(join(apiDist, 'shared/infrastructure/auth/auth.module.js'));
const { PG_POOL } = require(join(apiDist, 'shared/infrastructure/database/tokens.js'));
const { ExtensionHostModule } = require(
  join(apiDist, 'shared/infrastructure/extensions/extension-host.module.js')
);

const queries = [];
const pool = {
  query(sql, params) {
    queries.push({ sql, params });
    if (sql.includes('installation_user_suspensions')) {
      return Promise.resolve({ rows: [{ role: null, reason: null, suspended: false }] });
    }
    if (sql.includes('extension_sample_notes')) {
      return Promise.resolve({ rows: [{ count: 3 }] });
    }
    return Promise.reject(new Error(`unexpected query: ${sql}`));
  },
};

class StubDatabaseModule {}
Global()(StubDatabaseModule);
Module({ providers: [{ provide: PG_POOL, useValue: pool }], exports: [PG_POOL] })(
  StubDatabaseModule
);

class CheckModule {}
Module({
  imports: [
    StubDatabaseModule,
    AuthModule,
    ExtensionHostModule.register({ DOCUVATE_EXTENSION_PATH: sampleEntry }),
  ],
})(CheckModule);

async function main() {
  const app = await NestFactory.create(CheckModule, new FastifyAdapter(), { logger: false });
  await app.init();
  const server = app.getHttpAdapter().getInstance();
  await server.ready();
  try {
    const ping = await server.inject({ method: 'GET', url: '/extension-sample/ping' });
    assert.equal(ping.statusCode, 200, ping.body);
    assert.deepEqual(ping.json(), { extension: 'sample' });

    const count = await server.inject({
      method: 'GET',
      url: '/extension-sample/notes/count',
      headers: { 'x-docuvate-api-key': SERVICE_KEY },
    });
    assert.equal(count.statusCode, 200, count.body);
    assert.deepEqual(count.json(), { userId: USER_ID, count: 3 });
    assert.ok(
      queries.some((q) => q.sql.includes('extension_sample_notes') && q.params[0] === USER_ID),
      'sample route used the core pg pool'
    );

    const anonymous = await server.inject({
      method: 'GET',
      url: '/extension-sample/notes/count',
      headers: { 'x-docuvate-api-key': 'wrong-key' },
    });
    assert.notEqual(anonymous.statusCode, 200, 'core AuthGuard protects extension routes');
  } finally {
    await app.close();
  }
  console.log('extension sample (api): routes, AuthGuard and PG_POOL work');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
