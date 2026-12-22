// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createServer, type Server } from 'node:http';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PaperlessImportExecutor } from '../../src/modules/connectors/infrastructure/adapters/paperless/paperless-import.executor.js';
import { PaperlessImportRepository } from '../../src/modules/connectors/infrastructure/adapters/paperless/paperless-import.repository.js';
import { PgConnectorInstallationRepository } from '../../src/modules/connectors/infrastructure/pg-connector-installation.repository.js';
import { PgDocumentRepository } from '../../src/modules/documents/infrastructure/pg-document.repository.js';
import { PgFolderRepository } from '../../src/modules/folders/infrastructure/pg-folder.repository.js';
import { PgTaxonomyRepository } from '../../src/modules/taxonomy/infrastructure/pg-taxonomy.repository.js';
import type { ObjectStorage } from '../../src/shared/domain/ports.js';
import { UuidIdGenerator } from '../../src/shared/infrastructure/ids/uuid-id-generator.js';
import { SystemClock } from '../../src/shared/infrastructure/time/system-clock.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

const FIELDS = [
  { id: 1, name: 'Betrag', data_type: 'string', extra_data: null },
  { id: 2, name: 'Referenz', data_type: 'string', extra_data: null },
];
const AMOUNT = 'global:paperless_1_betrag';
const REFERENCE = 'global:paperless_2_referenz';

/** Values a person confirmed in Docuvate survive a later change of the document in Paperless. */
describe('Paperless re-import and confirmed values (integration)', () => {
  const pool = getIntegrationPool();
  const userId = newIsolationUserId();
  const documents = new PgDocumentRepository(pool);
  const imports = new PaperlessImportRepository(pool);
  const storage: ObjectStorage = {
    putObject: () => Promise.resolve(),
    getObject: () => Promise.resolve(Buffer.alloc(0)),
    deleteObject: () => Promise.resolve(),
  };
  const noop = { execute: () => Promise.resolve(undefined) };
  let server: Server;
  let baseUrl: string;
  let installationId: string;
  let paperless = { modified: '2026-12-01T10:00:00Z', checksum: 'a', amount: '10', reference: 'A' };

  beforeAll(async () => {
    server = createServer((req, res) => {
      const { pathname } = new URL(req.url ?? '/', 'http://localhost');
      if (pathname.endsWith('/download/')) {
        res.end(`%PDF-1.4 ${paperless.checksum}`);
        return;
      }
      const document = {
        id: 7,
        title: 'Rechnung',
        content: 'Rechnung',
        tags: [],
        correspondent: null,
        document_type: null,
        storage_path: null,
        created: '2026-11-30',
        modified: paperless.modified,
        checksum: paperless.checksum,
        original_file_name: 'rechnung.pdf',
        mime_type: 'application/pdf',
        notes: [],
        custom_fields: [
          { field: 1, value: paperless.amount },
          { field: 2, value: paperless.reference },
        ],
      };
      const results = pathname.startsWith('/api/custom_fields')
        ? FIELDS
        : pathname === '/api/documents/'
          ? [document]
          : [];
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify(
          pathname === '/api/documents/7/'
            ? document
            : { count: results.length, next: null, previous: null, results }
        )
      );
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('no port');
    baseUrl = `http://127.0.0.1:${String(address.port)}`;
    const client = await pool.connect();
    try {
      await insertSyntheticUser(client, {
        id: userId,
        name: 'Paperless IT',
        email: `${userId}@example.test`,
      });
    } finally {
      client.release();
    }
    const installation = await new PgConnectorInstallationRepository(pool).create({
      userId,
      pluginId: 'paperless',
      displayName: 'Paperless',
      credentials: { base_url: baseUrl, api_token: 'test' },
    });
    installationId = installation.id;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    await deleteSyntheticUser(pool, userId);
    await closeIntegrationPool();
  });

  async function runImport() {
    const executor = new PaperlessImportExecutor(
      imports,
      documents,
      new PgTaxonomyRepository(pool),
      new PgFolderRepository(pool),
      storage,
      new UuidIdGenerator(),
      new SystemClock(),
      noop,
      noop,
      noop,
      noop
    );
    const run = await imports.createRun({
      installationId,
      ocrMode: 'keep_paperless',
      includeArchivedPdf: false,
    });
    await executor.runImportJob(run, { base_url: baseUrl, api_token: 'test' });
    const errors = await pool.query(`SELECT * FROM connector_import_run_errors WHERE run_id = $1`, [
      run.id,
    ]);
    expect(errors.rows).toEqual([]);
    const [document] = await documents.listForUser(userId);
    return document;
  }

  it.each([
    ['metadata only', { modified: '2026-12-02T10:00:00Z', checksum: 'a' }],
    ['a new file', { modified: '2026-12-03T10:00:00Z', checksum: 'b' }],
  ])('keeps the confirmed value after %s changed', async (_name, change) => {
    const imported = await runImport();
    await documents.updateForUser(imported.id, userId, {
      extractionFields: [
        { key: AMOUNT, value: '99,00 EUR', userConfirmed: true },
        { key: REFERENCE, value: 'A' },
      ],
    });
    paperless = { ...paperless, ...change, amount: '20', reference: `neu-${change.checksum}` };

    const after = await runImport();
    const value = (key: string) => after.extraction?.fields.find((f) => f.key === key);
    expect(value(AMOUNT)).toMatchObject({ value: '99,00 EUR', userConfirmed: true });
    expect(value(REFERENCE)?.value).toBe(`neu-${change.checksum}`);
  });
});
