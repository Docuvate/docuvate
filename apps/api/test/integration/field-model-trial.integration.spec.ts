// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial doubles of collaborators */
import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PgDocumentRepository } from '../../src/modules/documents/infrastructure/pg-document.repository.js';
import { PgExtractionFieldFeedbackRepository } from '../../src/modules/extraction-feedback/infrastructure/pg-extraction-field-feedback.repository.js';
import type { ResolveFeatureFlagsUseCase } from '../../src/modules/feature-flags/application/resolve-feature-flags.use-case.js';
import { SchemaRankerService } from '../../src/modules/ml-pipeline/application/schema-ranker.service.js';
import {
  type MlWorkerCatalog,
  PRODUCTION_RELEASE_GATE,
} from '../../src/modules/ml-pipeline/domain/ml-pipeline.js';
import { PgMlPipelineRepository } from '../../src/modules/ml-pipeline/infrastructure/pg-ml-pipeline.repository.js';
import type { WorkerMlCatalogClient } from '../../src/modules/ml-pipeline/infrastructure/worker-ml-catalog.client.js';
import { FieldAnswersService } from '../../src/modules/recognized-fields/application/field-answers.service.js';
import type { FieldGateDefaultsReader } from '../../src/modules/recognized-fields/application/field-gate-defaults.reader.js';
import { FieldModelTrialService } from '../../src/modules/recognized-fields/application/field-model-trial.service.js';
import { PgFieldModelCaseReader } from '../../src/modules/recognized-fields/infrastructure/pg-field-model-case.reader.js';
import { PgSchemaFieldContextReader } from '../../src/modules/recognized-fields/infrastructure/pg-schema-field-context.reader.js';
import type {
  ConfirmedFieldValue,
  LabelFieldExtractionExample,
  LabelFieldExtractionPort,
  RecognizedFieldRepository,
  SchemaFieldExtractionResult,
} from '../../src/shared/domain/ports.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';

describe('Field model dry run (integration)', () => {
  const pool = getIntegrationPool();
  const alice = `trial-alice-${randomUUID()}`;
  const bob = `trial-bob-${randomUUID()}`;
  const [first, second, unconfirmed] = [randomUUID(), randomUUID(), randomUUID()];
  const schemaId = randomUUID();
  const documents = new PgDocumentRepository(pool);
  const feedback = new PgExtractionFieldFeedbackRepository(pool);

  const seen: { confirmed: ConfirmedFieldValue[]; examples: LabelFieldExtractionExample[] } = {
    confirmed: [],
    examples: [],
  };
  let ranked: SchemaFieldExtractionResult[] = [];
  const worker = {
    extractSchemaFields: (_b: unknown, _f: unknown, confirmed: ConfirmedFieldValue[]) => {
      seen.confirmed = confirmed;
      return Promise.resolve(ranked);
    },
    extractLabelFields: (
      _t: string,
      _n: string,
      _f: unknown,
      options?: { examples?: LabelFieldExtractionExample[] }
    ) => {
      seen.examples = options?.examples ?? [];
      return Promise.resolve([]);
    },
  } as unknown as LabelFieldExtractionPort;

  const def = (key: string, fieldType: string) => ({ id: key, key, label: key, fieldType });
  const catalog: MlWorkerCatalog = {
    encoderSpaceId: 'space',
    brokenArtifacts: [],
    schemaFieldRankers: [
      {
        implementationId: 'prism.direct',
        revision: '1',
        needsArtifact: true,
        artifacts: [
          {
            artifactId: 'toy',
            digest: 'd',
            licenseCommercialUse: 'verified',
            releaseStatus: 'not_approved',
            calibrated: true,
            fixture: false,
          },
        ],
      },
    ],
  };
  const trial = new FieldModelTrialService(
    documents,
    {
      listForUser: () =>
        Promise.resolve([def('total', 'currency'), def('note', 'text'), def('foreign', 'text')]),
    } as unknown as RecognizedFieldRepository,
    {
      read: () => Promise.resolve({ minLabelConfidence: 0.5 }),
    } as unknown as FieldGateDefaultsReader,
    new FieldAnswersService(worker, feedback, new PgSchemaFieldContextReader(pool)),
    new SchemaRankerService(
      new PgMlPipelineRepository(pool),
      worker,
      {} as unknown as ResolveFeatureFlagsUseCase
    ),
    { fetch: () => Promise.resolve(catalog) } as unknown as WorkerMlCatalogClient,
    new PgFieldModelCaseReader(pool),
    PRODUCTION_RELEASE_GATE
  );
  const builtIn = {
    implementationId: 'legacy.schema-fields',
    artifactId: null,
    artifactDigest: null,
    encoderSpaceId: null,
  };
  const input = { userId: alice, documentId: first, schemaId, model: builtIn, withExamples: true };

  beforeAll(async () => {
    for (const id of [alice, bob]) {
      await pool.query(
        `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
         VALUES ($1, $1, $1 || '@example.com', true, now(), now())`,
        [id]
      );
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SELECT set_config('app.tenant_id', $1, true)`, [alice]);
      await client.query(
        `INSERT INTO extraction_schemas (id, tenant_id, name, active_version)
         VALUES ($1, $2, 'Rechnung', 1)`,
        [schemaId, alice]
      );
      await client.query(
        `INSERT INTO extraction_schema_versions (schema_id, tenant_id, version, definition)
         VALUES ($1, $2, 1, $3)`,
        [
          schemaId,
          alice,
          JSON.stringify({
            fields: [
              { key: 'total', label: 'Gesamtbetrag', fieldType: 'currency' },
              { key: 'note', label: 'Notiz', fieldType: 'text' },
            ],
          }),
        ]
      );
      await client.query('COMMIT');
    } finally {
      client.release();
    }
    for (const [id, total, confirmed] of [
      [first, '10,00 EUR', true],
      [second, '20,00 EUR', true],
      [unconfirmed, '30,00 EUR', false],
    ] as const) {
      await pool.query(
        `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
         VALUES ($1, $2, 'a.pdf', 'a', 'application/pdf', 'k', 'ready')`,
        [id, alice]
      );
      await documents.saveExtraction(id, {
        text: `Summe ${total}`,
        fields: [
          { key: 'global:total', value: total, userConfirmed: confirmed },
          { key: 'global:note', value: '', userConfirmed: confirmed },
        ],
        blocks: [{ page: 1, x: 0.1, y: 0.1, width: 0.2, height: 0.02, text: total }],
      });
    }
    await feedback.insertCorrectionsIdempotent(
      alice,
      [first, second].map((documentId, i) => ({
        documentId,
        fieldKey: 'global:total',
        oldValue: '1,00 EUR',
        newValue: `${String(i + 1)}0,00 EUR`,
        labelTagIds: [],
        fieldTagId: null,
        position: null,
      }))
    );
  });

  afterAll(async () => {
    await pool.query(`DELETE FROM documents WHERE user_id = $1`, [alice]);
    await pool.query(`DELETE FROM "user" WHERE id = ANY($1)`, [[alice, bob]]);
    await closeIntegrationPool();
  });

  it('lists confirmed values by schema, including confirmed absence, per tenant', async () => {
    const cases = await trial.cases(alice);
    expect(cases.map((c) => c.documentId).sort()).toEqual([first, second].sort());
    expect(cases[0]).toMatchObject({ schemaId, schemaName: 'Rechnung' });
    expect(cases[0]?.fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'total', expected: 'value', corrected: true }),
        expect.objectContaining({ key: 'note', expected: 'absent', corrected: false }),
      ])
    );
    expect(await trial.cases(bob)).toEqual([]);
  });

  it('judges answers as processing would write them', async () => {
    ranked = [
      { key: 'total', value: '10.00', confidence: 0.9, abstained: false },
      { key: 'note', value: 'invented', confidence: 0.8, abstained: false },
    ];
    const { verdicts } = (await trial.evaluate(input)) ?? { verdicts: [] };
    expect(verdicts).toEqual(
      expect.arrayContaining([
        {
          key: 'total',
          bestCorrect: true,
          bestConfidence: 0.9,
          written: true,
          writtenCorrect: true,
        },
        expect.objectContaining({ key: 'note', written: true, writtenCorrect: false }),
      ])
    );
    ranked = [
      { key: 'total', value: '10,00 EUR', confidence: 0.4, abstained: true, decision: 'review' },
    ];
    const review = (await trial.evaluate(input))?.verdicts.find((v) => v.key === 'total');
    expect(review).toMatchObject({ bestCorrect: true, written: false, writtenCorrect: false });
  });

  it("never shows a model the document's own answers, and none at all without examples", async () => {
    ranked = [];
    await trial.evaluate(input);
    expect(seen.confirmed.map((c) => c.value)).toEqual(['20,00 EUR']);
    expect(seen.examples.map((e) => e.value)).toEqual(['20,00 EUR']);
    await trial.evaluate({ ...input, withExamples: false });
    expect(seen.confirmed).toEqual([]);
    expect(seen.examples).toEqual([]);
  });

  it('writes nothing and answers nothing for another tenant', async () => {
    ranked = [{ key: 'total', value: '99,00 EUR', confidence: 0.99, abstained: false }];
    await trial.evaluate({ ...input, documentId: unconfirmed });
    const doc = await documents.findByIdForUser(unconfirmed, alice);
    expect(doc?.extraction?.fields.find((f) => f.key === 'global:total')?.value).toBe('30,00 EUR');
    const runs = await pool.query(`SELECT 1 FROM document_ml_runs WHERE document_id = $1`, [first]);
    expect(runs.rows).toEqual([]);
    expect(await trial.evaluate({ ...input, userId: bob })).toBeNull();
  });

  it('offers every installed model with what keeps it from production', async () => {
    const models = await trial.models();
    expect(models.map((m) => m.implementationId)).toEqual(['legacy.schema-fields', 'prism.direct']);
    expect(models[0]?.releaseBlockers).toEqual([]);
    expect(models[1]?.releaseBlockers.length).toBeGreaterThan(0);
  });
});
