// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import type { ExtractedField, FeatureFlagsDto } from '@docuvate/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PgDocumentRepository } from '../../src/modules/documents/infrastructure/pg-document.repository.js';
import { PgExtractionFieldFeedbackRepository } from '../../src/modules/extraction-feedback/infrastructure/pg-extraction-field-feedback.repository.js';
import type { ResolveFeatureFlagsUseCase } from '../../src/modules/feature-flags/application/resolve-feature-flags.use-case.js';
import type { SetTenantFeatureFlagOverrideUseCase } from '../../src/modules/feature-flags/application/set-tenant-feature-flag-override.use-case.js';
import { PgJobOutboxRepository } from '../../src/modules/job-outbox/infrastructure/pg-job-outbox.repository.js';
import { MlPipelineAdminService } from '../../src/modules/ml-pipeline/application/ml-pipeline-admin.service.js';
import { MlSuggestionsService } from '../../src/modules/ml-pipeline/application/ml-suggestions.service.js';
import {
  SchemaRankerService,
  type SchemaRankingRequest,
} from '../../src/modules/ml-pipeline/application/schema-ranker.service.js';
import {
  type MlReleaseGate,
  type MlWorkerCatalog,
  PRODUCTION_RELEASE_GATE,
} from '../../src/modules/ml-pipeline/domain/ml-pipeline.js';
import { PgMlPipelineRepository } from '../../src/modules/ml-pipeline/infrastructure/pg-ml-pipeline.repository.js';
import type { WorkerMlCatalogClient } from '../../src/modules/ml-pipeline/infrastructure/worker-ml-catalog.client.js';
import type { DocumentAuthorizationService } from '../../src/shared/application/document-authorization.service.js';
import type { AuthorizationSubject } from '../../src/shared/domain/authorization.js';
import { ConflictError, NotFoundError, ValidationError } from '../../src/shared/domain/errors.js';
import {
  type LabelFieldExtractionPort,
  MlPlanUnavailableError,
  type SchemaFieldExtractionResult,
  type SchemaRankerPlan,
} from '../../src/shared/domain/ports.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';

const DIGEST = 'a'.repeat(64);

/** Partial stand-in for a collaborator; only the members the tests call exist. */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters
function fake<T>(members: object): T {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return members as T;
}

describe('ML pipeline profiles (integration)', () => {
  const pool = getIntegrationPool();
  const repository = new PgMlPipelineRepository(pool);
  const admin = 'ml-admin';
  const alice = 'ml-alice';
  const bob = 'ml-bob';
  const documentId = randomUUID();

  let catalog: MlWorkerCatalog | null = {
    encoderSpaceId: 'space-1',
    brokenArtifacts: [],
    schemaFieldRankers: [
      {
        implementationId: 'legacy.schema-fields',
        revision: '1',
        needsArtifact: false,
        artifacts: [],
      },
      ...['prism.direct', 'prism.dual', 'prism.fusion'].map((implementationId) => ({
        implementationId,
        revision: '1',
        needsArtifact: true,
        artifacts: [
          {
            artifactId: 'toy',
            digest: DIGEST,
            licenseCommercialUse: 'unverified',
            releaseStatus: 'not_approved',
            calibrated: true,
            fixture: true,
          },
        ],
      })),
    ],
  };
  const catalogClient = fake<WorkerMlCatalogClient>({ fetch: () => Promise.resolve(catalog) });
  let experimental = true;
  const flags = fake<ResolveFeatureFlagsUseCase>({
    execute: () =>
      Promise.resolve(fake<FeatureFlagsDto>({ experimentalResearchModels: experimental })),
  });

  const enabledFor: string[] = [];
  const setFlag = fake<SetTenantFeatureFlagOverrideUseCase>({
    execute: (input: { tenantId: string }) => {
      enabledFor.push(input.tenantId);
      experimental = true;
      return Promise.resolve();
    },
  });
  const testGate: MlReleaseGate = { blockers: () => [] };
  const productionAdmin = new MlPipelineAdminService(
    repository,
    catalogClient,
    flags,
    setFlag,
    PRODUCTION_RELEASE_GATE
  );
  const gatedAdmin = new MlPipelineAdminService(
    repository,
    catalogClient,
    flags,
    setFlag,
    testGate
  );

  const calls: (SchemaRankerPlan | null)[] = [];
  let planAvailable = true;
  const answer: SchemaFieldExtractionResult = {
    key: 'total',
    value: '99,00 EUR',
    confidence: 0.6,
    abstained: true,
    decision: 'review',
    page: 1,
    bbox: [0.4, 0.5, 0.55, 0.52],
  };
  const worker = fake<LabelFieldExtractionPort>({
    extractSchemaFields: (
      _blocks: unknown,
      _fields: unknown,
      _confirmed: unknown,
      options?: { plan: SchemaRankerPlan }
    ) => {
      calls.push(options?.plan ?? null);
      if (options && !planAvailable) {
        return Promise.reject(new MlPlanUnavailableError('artifact missing'));
      }
      return Promise.resolve([
        options ? answer : { key: 'total', value: '1,00 EUR', confidence: 0.9, abstained: false },
      ]);
    },
  });
  const ranker = new SchemaRankerService(repository, worker, flags);

  const request: SchemaRankingRequest = {
    documentId,
    userId: alice,
    blocks: [{ page: 1, x: 0.4, y: 0.5, width: 0.15, height: 0.02, text: '99,00 EUR' }],
    pages: [{ page: 1, width: 595, height: 842 }],
    fields: [{ key: 'total', label: 'Total', fieldType: 'currency' }],
    confirmed: [],
  };

  let prismRevision = 0;
  const stateVersion = async () => (await repository.readState()).version;

  beforeAll(async () => {
    await pool.query(
      `TRUNCATE ml_pipeline_profiles, ml_pipeline_bindings RESTART IDENTITY CASCADE`
    );
    await pool.query(
      `UPDATE ml_pipeline_state SET active_revision = 0, candidate_revision = NULL,
         candidate_mode = 'off'`
    );
    for (const id of [admin, alice, bob, 'ml-carol']) {
      await pool.query(
        `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
         VALUES ($1, $1, $1 || '@example.com', true, now(), now()) ON CONFLICT DO NOTHING`,
        [id]
      );
    }
    await pool.query(
      `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
       VALUES ($1, $2, 'a.pdf', 'a', 'application/pdf', 'k', 'ready')`,
      [documentId, alice]
    );
  });

  afterAll(async () => {
    await pool.query(`DELETE FROM documents WHERE user_id = ANY($1)`, [[alice, bob]]);
    await pool.query(
      `UPDATE ml_pipeline_state SET active_revision = 0, candidate_revision = NULL,
         candidate_mode = 'off'`
    );
    await closeIntegrationPool();
  });

  it('starts on Legacy and pins nothing else', async () => {
    const state = await productionAdmin.state(admin);
    expect(state.activeRevision).toBe(0);
    expect(state.profiles.at(-1)?.preset).toBe('legacy');
    const [builtIn, ...others] = state.rankerModels;
    expect(builtIn.releaseBlockers).toEqual([]);
    expect(others.length).toBeGreaterThan(0);
    expect(others.every((m) => m.releaseBlockers.length > 0)).toBe(true);
    expect(state.slots.filter((s) => !s.locked).map((s) => s.slotId)).toEqual([
      'schema-field-ranker',
    ]);
  });

  it('refuses overrides of locked slots and implementations without an artifact', async () => {
    await expect(
      productionAdmin.createProfile(admin, {
        preset: 'legacy',
        overrides: [{ slotId: 'search', implementationId: 'x' }],
      })
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(productionAdmin.createProfile(admin, { preset: 'prism' })).rejects.toBeInstanceOf(
      ValidationError
    );
  });

  it('saves an override draft as an immutable revision that changes nothing', async () => {
    const validation = await productionAdmin.createProfile(admin, {
      preset: 'prism',
      overrides: [
        { slotId: 'schema-field-ranker', implementationId: 'prism.direct', artifactId: 'toy' },
      ],
    });
    prismRevision = validation.revision;
    expect(validation.errors).toEqual([]);
    expect(validation.releaseBlockers.length).toBeGreaterThan(0);
    expect((await repository.readState()).activeRevision).toBe(0);
    const stored = await repository.findProfile(prismRevision);
    const binding = stored?.bindings.find((b) => b.slotId === 'schema-field-ranker');
    expect(binding).toMatchObject({
      implementationId: 'prism.direct',
      artifactDigest: DIGEST,
      encoderSpaceId: 'space-1',
      isOverride: true,
    });
    await expect(
      pool.query(`UPDATE ml_pipeline_bindings SET artifact_digest = 'x'`)
    ).rejects.toThrow(/immutable/);
  });

  it('the production gate blocks activation of an unreleased artifact', async () => {
    await expect(
      productionAdmin.activate(admin, prismRevision, await stateVersion())
    ).rejects.toThrow(/never be released/);
    expect((await repository.readState()).activeRevision).toBe(0);
  });

  it('shadow records a run and writes no suggestion; review writes suggestions only', async () => {
    experimental = false;
    await expect(
      productionAdmin.setCandidate(admin, prismRevision, 'shadow', await stateVersion())
    ).rejects.toBeInstanceOf(ValidationError);
    expect(enabledFor).toEqual([]);
    await productionAdmin.setCandidate(admin, prismRevision, 'review', await stateVersion(), true);
    expect(enabledFor).toEqual([admin]);
    await productionAdmin.setCandidate(admin, prismRevision, 'shadow', await stateVersion());
    await ranker.runCandidate(request, new Map(), new Set());
    expect(await repository.listPendingSuggestions(alice, documentId)).toEqual([]);

    await productionAdmin.setCandidate(admin, prismRevision, 'review', await stateVersion());
    await ranker.runCandidate(request, new Map(), new Set(['total']));
    expect(await repository.listPendingSuggestions(alice, documentId)).toEqual([]);
    await ranker.runCandidate(request, new Map(), new Set());
    expect(await repository.listPendingSuggestions(alice, documentId)).toHaveLength(1);
    const stats = await repository.runStats();
    expect(stats.map((s) => s.stage).sort()).toEqual(['review', 'shadow']);
  });

  it('a stale state version is a conflict', async () => {
    const version = await stateVersion();
    await gatedAdmin.activate(admin, prismRevision, version);
    await expect(gatedAdmin.activate(admin, 0, version)).rejects.toBeInstanceOf(ConflictError);
    const state = await repository.readState();
    expect(state).toMatchObject({ activeRevision: prismRevision, candidateMode: 'off' });
  });

  it('a job keeps the revision it was enqueued with, until it is scheduled anew', async () => {
    const outbox = new PgJobOutboxRepository(pool);
    const first = await outbox.scheduleDocumentExtraction(documentId, alice);
    await gatedAdmin.activate(admin, 0, await stateVersion());
    const again = await outbox.scheduleDocumentExtraction(documentId, alice);
    expect(again.outboxId).toBe(first.outboxId);
    expect((await outbox.findById(first.outboxId))?.mlProfileRevision).toBe(prismRevision);

    calls.length = 0;
    const pinned = await ranker.rank(request, prismRevision);
    expect(pinned.revision).toBe(prismRevision);
    expect(calls[0]).toMatchObject({ implementationId: 'prism.direct', artifactDigest: DIGEST });

    await pool.query(`UPDATE job_outbox SET status = 'done' WHERE id = $1`, [first.outboxId]);
    await outbox.scheduleDocumentExtraction(documentId, alice);
    expect((await outbox.findById(first.outboxId))?.mlProfileRevision).toBe(0);
    calls.length = 0;
    expect((await ranker.rank(request)).revision).toBe(0);
    expect(calls).toEqual([null]);
  });

  it('falls back to Legacy when the pinned artifact is gone, and records why', async () => {
    planAvailable = false;
    const ranking = await ranker.rank(request, prismRevision);
    planAvailable = true;
    expect(ranking.revision).toBe(0);
    expect(ranking.results?.[0]?.value).toBe('1,00 EUR');
    const row = await pool.query<{ stage: string; reason: string }>(
      `SELECT stage, reason FROM document_ml_runs ORDER BY created_at DESC LIMIT 1`
    );
    expect(row.rows[0]).toEqual({ stage: 'fallback', reason: 'artifact missing' });
  });

  it('can always roll back to Legacy without a worker', async () => {
    await gatedAdmin.activate(admin, prismRevision, await stateVersion());
    catalog = null;
    await expect(
      gatedAdmin.activate(admin, prismRevision, await stateVersion())
    ).rejects.toBeInstanceOf(ValidationError);
    await productionAdmin.activate(admin, 0, await stateVersion());
    expect((await repository.readState()).activeRevision).toBe(0);
  });

  it('keeps suggestions per tenant and writes a field only on accept', async () => {
    const documents = new PgDocumentRepository(pool);
    await documents.saveExtraction(documentId, {
      text: '99,00 EUR',
      fields: [{ key: 'global:other', value: 'kept', userConfirmed: true }],
      blocks: request.blocks,
    });
    const suggestions = new MlSuggestionsService(
      repository,
      documents,
      new PgExtractionFieldFeedbackRepository(pool),
      fake<DocumentAuthorizationService>({ assert: () => Promise.resolve() })
    );
    const subject = fake<AuthorizationSubject>({});
    const [pending] = await repository.listPendingSuggestions(alice, documentId);
    expect(pending).toBeDefined();
    expect(await repository.listPendingSuggestions(bob, documentId)).toEqual([]);
    expect(await repository.decideSuggestion(bob, documentId, pending.id, 'accepted')).toBeNull();
    await expect(
      suggestions.decide(documentId, bob, subject, pending.id, 'accepted')
    ).rejects.toBeInstanceOf(NotFoundError);

    await suggestions.decide(documentId, alice, subject, pending.id, 'accepted');
    const doc = await documents.findByIdForUser(documentId, alice);
    expect(doc?.extraction?.fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'global:total', value: '99,00 EUR', userConfirmed: true }),
        expect.objectContaining({ key: 'global:other', value: 'kept', userConfirmed: true }),
      ])
    );
    const exemplars = await repository.exemplars(alice, ['total'], randomUUID(), 50);
    expect(exemplars).toHaveLength(1);
    expect(exemplars[0]?.position).toMatchObject({ page: 1 });
    expect(await repository.exemplars(bob, ['total'], randomUUID(), 50)).toEqual([]);
    expect(await repository.exemplars(alice, ['total'], documentId, 50)).toEqual([]);
  });

  it('takes examples from the documents most like this one, not from the newest', async () => {
    const documents = new PgDocumentRepository(pool);
    const carol = 'ml-carol';
    const add = async (sender: string, value: string) => {
      const id = randomUUID();
      await pool.query(
        `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
         VALUES ($1, $2, 'a.pdf', $3, 'application/pdf', 'k', 'ready')`,
        [id, carol, value]
      );
      await documents.saveExtraction(id, {
        text: `${sender} Rechnung Betrag ${value}`,
        fields: [{ key: 'global:total', value, userConfirmed: true }],
        blocks: [{ page: 1, x: 0.5, y: 0.5, width: 0.1, height: 0.02, text: value }],
      });
      await new PgExtractionFieldFeedbackRepository(pool).upsertConfirmations(carol, [
        {
          documentId: id,
          fieldKey: 'global:total',
          value,
          labelTagIds: [],
          fieldTagId: null,
          position: {
            source: 'user_region',
            page: 1,
            docCharStart: null,
            docCharEnd: null,
            blockIndexes: [],
            bbox: { x0: 0.5, y0: 0.5, x1: 0.6, y1: 0.52 },
          },
        },
      ]);
      return id;
    };
    const target = await add('Stadtwerke Musterstadt Kundenservice', '1,00');
    await add('Stadtwerke Musterstadt Kundenservice', '2,00');
    // Newer, but from other senders.
    await add('Bäckerei Sonnenschein Backwaren', '3,00');
    await add('Autohaus Nordlicht Werkstatt', '4,00');

    const [best, ...rest] = await repository.exemplars(carol, ['total'], target, 1);
    expect(rest).toEqual([]);
    expect(best.value).toBe('2,00');
    expect(await repository.exemplars(carol, ['total'], target, 50)).toHaveLength(3);
  });

  it('a new extraction never removes or replaces confirmed values', async () => {
    const documents = new PgDocumentRepository(pool);
    await documents.saveExtraction(documentId, {
      text: 'again',
      fields: [
        { key: 'global:total', value: '1,00 EUR', confidence: 0.9 },
        { key: 'global:fresh', value: 'new' },
      ],
      blocks: [],
    });
    const fields = (await documents.findByIdForUser(documentId, alice))?.extraction?.fields;
    expect(fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'global:total', value: '99,00 EUR', userConfirmed: true }),
        expect.objectContaining({ key: 'global:other', value: 'kept', userConfirmed: true }),
        expect.objectContaining({ key: 'global:fresh', value: 'new' }),
      ])
    );
    expect(fields).toHaveLength(3);
  });

  it('an automatic write holding an old field list keeps what a person decided meanwhile', async () => {
    const documents = new PgDocumentRepository(pool);
    const write = (fields: ExtractedField[], automatic = false) =>
      documents.updateForUser(documentId, alice, {
        extractionFields: fields,
        ...(automatic ? { automatic: true } : {}),
      });
    const stored = async () =>
      (await documents.findByIdForUser(documentId, alice))?.extraction?.fields ?? [];

    await write([
      { key: 'global:total', value: 'recognized', confidence: 0.9 },
      { key: 'global:note', value: 'confirmed earlier', userConfirmed: true },
    ]);
    const stale = await stored();
    // A person confirms one value and takes back another while the model runs.
    await write([
      { key: 'global:total', value: 'by a person', userConfirmed: true },
      { key: 'global:empty', value: '', userConfirmed: true },
    ]);
    await write([...stale, { key: 'global:empty', value: 'invented', confidence: 0.9 }], true);

    const fields = await stored();
    expect(fields).toContainEqual(
      expect.objectContaining({ key: 'global:total', value: 'by a person', userConfirmed: true })
    );
    expect(fields).toContainEqual(
      expect.objectContaining({ key: 'global:empty', value: '', userConfirmed: true })
    );
    expect(fields.some((f) => f.key === 'global:note')).toBe(false);
  });
});
