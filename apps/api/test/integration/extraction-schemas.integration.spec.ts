/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial use-case doubles */
import { randomUUID } from 'node:crypto';

import type { ExtractionSchemaDefinition } from '@docuvate/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { InstallationMembershipService } from '../../src/modules/auth/infrastructure/installation-membership.service.js';
import { CalendarFeedService } from '../../src/modules/extraction-schemas/application/calendar-feed.service.js';
import { DataViewService } from '../../src/modules/extraction-schemas/application/data-view.service.js';
import { DeadlineRemindersService } from '../../src/modules/extraction-schemas/application/deadline-reminders.service.js';
import { DeadlinesService } from '../../src/modules/extraction-schemas/application/deadlines.service.js';
import { ExtractionSchemaService } from '../../src/modules/extraction-schemas/application/extraction-schema.use-cases.js';
import { PersonScopeResolver } from '../../src/modules/extraction-schemas/application/person-scope.js';
import { PgCalendarFeedRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-calendar-feed.repository.js';
import { PgDataViewRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-data-view.repository.js';
import { PgDeadlineRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-deadline.repository.js';
import { PgDeadlineReminderRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-deadline-reminder.repository.js';
import { PgExtractionSchemaRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import { MarketplaceService } from '../../src/modules/marketplace/application/marketplace.service.js';
import { PgMarketplaceRepository } from '../../src/modules/marketplace/infrastructure/pg-marketplace.repository.js';
import type {
  ListRecognizedFieldsUseCase,
  ReplaceRecognizedFieldsUseCase,
} from '../../src/modules/recognized-fields/application/recognized-field.use-cases.js';
import { PgRecognizedFieldRepository } from '../../src/modules/recognized-fields/infrastructure/pg-recognized-field.repository.js';
import { PgSchemaFieldContextReader } from '../../src/modules/recognized-fields/infrastructure/pg-schema-field-context.reader.js';
import { PgTaxonomyRepository } from '../../src/modules/taxonomy/infrastructure/pg-taxonomy.repository.js';
import { AuthExtensionHooks } from '../../src/shared/infrastructure/auth/auth-extension-hooks.js';
import { withTenantPgClient } from '../../src/shared/infrastructure/database/tenant-pg.js';
import { AutomationExtensionHooks } from '../../src/shared/infrastructure/extensions/automation-extension-hooks.js';
import { DeletionExtensionHooks } from '../../src/shared/infrastructure/extensions/deletion-extension-hooks.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import {
  deleteSyntheticUser,
  insertSyntheticUser,
  newIsolationUserId,
} from './pg-test-isolation.js';

function field(key: string, label: string): ExtractionSchemaDefinition['fields'][number] {
  return {
    key,
    label,
    fieldType: 'text',
    required: true,
    description: '',
    positiveExamples: [],
    negativeExamples: [],
    showInFilter: false,
  };
}

describe('extraction schemas (Postgres)', () => {
  const pool = getIntegrationPool();
  const repository = new PgExtractionSchemaRepository(pool);
  const recognized = new PgRecognizedFieldRepository(pool);
  // Only the catalog write is under test; re-extraction scheduling is covered elsewhere.
  const listFields = { execute: (userId: string) => recognized.listForUser(userId) };
  const replaceFields = {
    execute: (userId: string, body: Parameters<ReplaceRecognizedFieldsUseCase['execute']>[1]) =>
      recognized.replaceForUser(
        userId,
        body.fields.map((f, index) => ({
          key: f.key,
          label: f.label,
          fieldType: f.fieldType ?? 'text',
          sortOrder: f.sortOrder ?? index,
          extractForAllDocuments: f.extractForAllDocuments ?? false,
          showInFilter: f.showInFilter ?? false,
          gateLabelIds: f.gateLabelIds ?? [],
          gateLabelMatch: f.gateLabelMatch === 'any' ? 'any' : 'all',
          minLabelConfidence: f.minLabelConfidence ?? null,
          confidenceGateEnabled: f.confidenceGateEnabled ?? null,
        }))
      ),
  };
  const service = new ExtractionSchemaService(
    repository,
    listFields as unknown as ListRecognizedFieldsUseCase,
    replaceFields as unknown as ReplaceRecognizedFieldsUseCase,
    new MarketplaceService(
      new PgMarketplaceRepository(pool),
      repository,
      new PgTaxonomyRepository(pool),
      new AutomationExtensionHooks()
    ),
    new DeletionExtensionHooks()
  );
  let userA: string;
  let suspendedUser = '';
  let userB: string;

  beforeAll(async () => {
    userA = newIsolationUserId();
    userB = newIsolationUserId();
    const client = await pool.connect();
    try {
      await insertSyntheticUser(client, { id: userA, name: 'A', email: `${userA}@example.test` });
      await insertSyntheticUser(client, { id: userB, name: 'B', email: `${userB}@example.test` });
    } finally {
      client.release();
    }
    await recognized.replaceForUser(userA, [
      {
        key: 'absender',
        label: 'Absender',
        fieldType: 'text',
        sortOrder: 0,
        extractForAllDocuments: true,
        showInFilter: true,
        gateLabelIds: [],
        gateLabelMatch: 'all',
        minLabelConfidence: null,
        confidenceGateEnabled: null,
      },
    ]);
  }, 60_000);

  afterAll(async () => {
    await deleteSyntheticUser(pool, userA);
    await deleteSyntheticUser(pool, userB);
    await closeIntegrationPool();
  });

  it('publishes versions, syncs recognized fields, rolls back and isolates tenants', async () => {
    const created = await service.create(userA, {
      name: 'Eingangsrechnung',
      draft: { fields: [field('Rechnungsnummer', 'Rechnungsnummer')], labelIds: [] },
    });
    expect(created.activeVersion).toBeNull();
    expect(created.hasUnpublishedChanges).toBe(true);
    expect(created.draft.fields[0]?.key).toBe('rechnungsnummer');

    const v1 = await service.publish(userA, created.id, 'Erste Version');
    expect(v1.activeVersion).toBe(1);
    expect(v1.hasUnpublishedChanges).toBe(false);
    expect((await recognized.listForUser(userA)).map((f) => f.key)).toEqual([
      'absender',
      'rechnungsnummer',
    ]);

    await service.update(userA, created.id, {
      draft: {
        fields: [
          field('rechnungsnummer', 'Rechnungsnummer'),
          field('gesamtbetrag', 'Gesamtbetrag'),
        ],
        labelIds: [],
      },
    });
    const v2 = await service.publish(userA, created.id, undefined);
    expect(v2.activeVersion).toBe(2);
    expect(v2.versions.map((v) => v.version)).toEqual([2, 1]);
    expect((await recognized.listForUser(userA)).map((f) => f.key).sort()).toEqual([
      'absender',
      'gesamtbetrag',
      'rechnungsnummer',
    ]);

    const rolledBack = await service.activate(userA, created.id, 1);
    expect(rolledBack.activeVersion).toBe(1);
    expect(rolledBack.hasUnpublishedChanges).toBe(true);
    expect((await recognized.listForUser(userA)).map((f) => f.key).sort()).toEqual([
      'absender',
      'rechnungsnummer',
    ]);

    await expect(service.create(userA, { name: ' eingangsrechnung ' })).rejects.toThrow();

    const other = await service.create(userA, {
      name: 'Gutschrift',
      draft: {
        fields: [{ ...field('rechnungsnummer', 'Nummer'), fieldType: 'number' }],
        labelIds: [],
      },
    });
    await expect(service.publish(userA, other.id, undefined)).rejects.toThrow(/anderen Typ/);

    expect(await service.list(userB)).toEqual([]);
    const leaked = await withTenantPgClient(pool, userB, async (client) => {
      const result = await client.query<{ schema_id: string }>(
        'SELECT schema_id FROM extraction_schema_versions'
      );
      return result.rows;
    });
    expect(leaked).toEqual([]);

    await service.delete(userA, created.id);
    expect((await recognized.listForUser(userA)).map((f) => f.key)).toEqual(['absender']);
  });

  it('publishes immutable data revisions and shows current vs published', async () => {
    const dataViews = new DataViewService(repository, new PgDataViewRepository(pool));
    const docId = randomUUID();
    const client = await pool.connect();
    try {
      await client.query(
        `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
         VALUES ($1, $2, 're.pdf', 'Rechnung 1', 'application/pdf', $3, 'ready')`,
        [docId, userA, `storage/${docId}`]
      );
      await client.query(
        `INSERT INTO document_field_values (document_id, field_storage_key, value_text, confidence)
         VALUES ($1, 'global:total', '1.570,80 €', 0.9)`,
        [docId]
      );
    } finally {
      client.release();
    }
    const schema = await service.create(userA, {
      name: 'Daten',
      draft: { fields: [{ ...field('total', 'Gesamt'), fieldType: 'currency' }], labelIds: [] },
    });
    await expect(dataViews.view(userA, schema.id, 'current')).rejects.toThrow();
    await service.publish(userA, schema.id, undefined);

    const current = await dataViews.view(userA, schema.id, 'current');
    const row = current.rows.find((r) => r.documentId === docId);
    expect(row?.values.total.text).toBe('1.570,80 €');
    expect(row?.publishedRevision).toBeNull();

    const first = await dataViews.publish(userA, schema.id, [docId]);
    expect(first.published).toEqual([{ documentId: docId, revision: 1 }]);
    const again = await dataViews.publish(userA, schema.id, [docId]);
    expect(again.unchanged).toEqual([docId]);

    await withTenantPgClient(pool, userA, (c) =>
      c.query(
        `UPDATE document_field_values SET value_text = '1.309,00 €', user_confirmed = true
          WHERE document_id = $1`,
        [docId]
      )
    );
    const changed = await dataViews.view(userA, schema.id, 'current');
    expect(changed.rows.find((r) => r.documentId === docId)?.changedSincePublished).toBe(true);
    const published = await dataViews.view(userA, schema.id, 'published');
    expect(published.rows.map((r) => r.values.total.text)).toEqual(['1.570,80 €']);

    await dataViews.publish(userA, schema.id, [docId]);
    const revisions = await dataViews.revisions(userA, schema.id, docId);
    expect(revisions.map((r) => [r.revision, r.values.total.text])).toEqual([
      [2, '1.309,00 €'],
      [1, '1.570,80 €'],
    ]);

    await expect(
      withTenantPgClient(pool, userA, (c) =>
        c.query(`UPDATE document_data_revision_values SET value_text = 'x'`)
      )
    ).rejects.toThrow(/immutable/);
    await expect(dataViews.publish(userB, schema.id, [docId])).rejects.toThrow();
  });

  it('measures field quality on confirmations and corrections only', async () => {
    const dataViews = new DataViewService(repository, new PgDataViewRepository(pool));
    const docs = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    const client = await pool.connect();
    try {
      for (const id of docs) {
        await client.query(
          `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
           VALUES ($1, $2, 'q.pdf', 'Q', 'application/pdf', $3, 'ready')`,
          [id, userA, `storage/${id}`]
        );
      }
      // Three documents have a number; one of them was confirmed, one corrected; the fourth
      // number was missing and added by a person.
      for (const id of docs.slice(0, 3)) {
        await client.query(
          `INSERT INTO document_field_values (document_id, field_storage_key, value_text)
           VALUES ($1, 'global:qnum', 'R-1')`,
          [id]
        );
      }
      const nameId = async (user: string) =>
        (
          await client.query<{ id: string }>(
            `INSERT INTO extraction_field_names (user_id, name) VALUES ($1, 'qnum')
             ON CONFLICT (user_id, name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
            [user]
          )
        ).rows[0]?.id;
      const a = await nameId(userA);
      await client.query(
        `INSERT INTO extraction_field_confirmations (user_id, document_id, field_key, field_name_id)
         VALUES ($1, $2, 'global:qnum', $3)`,
        [userA, docs[0], a]
      );
      await client.query(
        `INSERT INTO extraction_field_corrections
           (user_id, document_id, field_key, old_value, new_value, field_name_id)
         VALUES ($1, $2, 'global:qnum', 'R-9', 'R-1', $4), ($1, $3, 'global:qnum', '', 'R-4', $4)`,
        [userA, docs[1], docs[3], a]
      );
      // Another tenant's decisions never count.
      await client.query(
        `INSERT INTO extraction_field_confirmations (user_id, document_id, field_key, field_name_id)
         VALUES ($1, $2, 'global:qnum', $3)`,
        [userB, docs[2], await nameId(userB)]
      );
    } finally {
      client.release();
    }
    const schema = await service.create(userA, {
      name: 'Qualität',
      draft: { fields: [field('qnum', 'Nummer')], labelIds: [] },
    });
    await service.publish(userA, schema.id, undefined);
    const quality = await dataViews.quality(userA, schema.id);
    const q = quality.fields.find((f) => f.key === 'qnum');
    expect(q).toMatchObject({ confirmed: 1, corrected: 1, added: 1, accuracy: 0.5 });
    expect(q?.withValue).toBeGreaterThanOrEqual(3);
    expect(quality.documents).toBeGreaterThanOrEqual(4);
  });

  it('reads schema meanings and confirmed values with their layout for the ranker', async () => {
    const reader = new PgSchemaFieldContextReader(pool);
    const schema = await service.create(userA, {
      name: 'Kontext',
      draft: {
        fields: [
          {
            ...field('ctx_number', 'Belegnummer'),
            description: 'Nummer des Belegs',
            positiveExamples: ['B-1'],
            negativeExamples: ['K-9'],
          },
        ],
        labelIds: [],
      },
    });
    await service.publish(userA, schema.id, undefined);
    const confirmedDoc = randomUUID();
    const currentDoc = randomUUID();
    const client = await pool.connect();
    try {
      for (const id of [confirmedDoc, currentDoc]) {
        await client.query(
          `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
           VALUES ($1, $2, 'b.pdf', 'Beleg', 'application/pdf', $3, 'ready')`,
          [id, userA, `storage/${id}`]
        );
      }
      await client.query(
        `INSERT INTO document_field_values (document_id, field_storage_key, value_text, user_confirmed)
         VALUES ($1, 'global:ctx_number', 'B-77', true), ($2, 'global:ctx_number', 'B-78', true)`,
        [confirmedDoc, currentDoc]
      );
      await client.query(
        `INSERT INTO document_extraction_blocks (document_id, position, page, x, y, width, height, text)
         VALUES ($1, 0, 1, 0.1, 0.1, 0.2, 0.02, 'Belegnummer'), ($1, 1, 1, 0.4, 0.1, 0.1, 0.02, 'B-77')`,
        [confirmedDoc]
      );
    } finally {
      client.release();
    }
    const meanings = await reader.meanings(userA, ['ctx_number', 'unknown']);
    expect(meanings.get('ctx_number')).toEqual({
      description: 'Nummer des Belegs',
      positiveExamples: ['B-1'],
      negativeExamples: ['K-9'],
    });
    const confirmed = await reader.confirmedValues(userA, ['ctx_number'], currentDoc);
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0]?.fieldKey).toBe('ctx_number');
    expect(confirmed[0]?.value).toBe('B-77');
    expect(confirmed[0]?.blocks.map((b) => b.text)).toEqual(['Belegnummer', 'B-77']);
    expect(await reader.confirmedValues(userB, ['ctx_number'], currentDoc)).toEqual([]);
  });
  it('lists deadlines from date-role fields with the amount next to them, isolated per tenant', async () => {
    const deadlines = new DeadlinesService(repository, new PgDeadlineRepository(pool));
    const docId = randomUUID();
    const client = await pool.connect();
    try {
      await client.query(
        `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
         VALUES ($1, $2, 'v.pdf', 'Mobilfunkvertrag', 'application/pdf', $3, 'ready')`,
        [docId, userA, `storage/${docId}`]
      );
      await client.query(
        `INSERT INTO document_field_values
           (document_id, field_storage_key, value_text, value_date, value_numeric, confidence, user_confirmed)
         VALUES ($1, 'global:kuendbar_bis', '30.06.2027', '2027-06-30', NULL, 0.8, false),
                ($1, 'global:vertragsende', '31.12.2027', '2027-12-31', NULL, 0.9, true),
                ($1, 'global:monatsbetrag', '39,99 €', NULL, 39.99, 0.9, true),
                ($1, 'global:kundennummer', 'K-1', NULL, NULL, 0.9, true)`,
        [docId]
      );
    } finally {
      client.release();
    }
    await expect(
      service.create(userA, {
        name: 'Falsche Rolle',
        draft: { fields: [{ ...field('x', 'X'), role: 'due' }], labelIds: [] },
      })
    ).rejects.toThrow(/passt nicht zum Typ/);
    const schema = await service.create(userA, {
      name: 'Verträge mit Fristen',
      draft: {
        fields: [
          { ...field('kuendbar_bis', 'Kündbar bis'), fieldType: 'date', role: 'notice_deadline' },
          { ...field('vertragsende', 'Vertragsende'), fieldType: 'date', role: 'term_end' },
          { ...field('monatsbetrag', 'Monatsbetrag'), fieldType: 'currency', role: 'payable' },
          field('kundennummer', 'Kundennummer'),
        ],
        labelIds: [],
      },
    });
    expect((await service.list(userA)).find((s) => s.id === schema.id)?.draft.fields[0]?.role).toBe(
      'notice_deadline'
    );
    expect((await deadlines.list(userA, '2027-01-01', '2027-12-31')).items).toEqual([]);
    await service.publish(userA, schema.id, undefined);

    const all = await deadlines.list(userA, '2027-01-01', '2027-12-31');
    const mine = all.items.filter((d) => d.documentId === docId);
    expect(mine.map((d) => [d.date, d.role, d.confirmed])).toEqual([
      ['2027-06-30', 'notice_deadline', false],
      ['2027-12-31', 'term_end', true],
    ]);
    expect(mine[0]?.amount).toEqual({
      value: 39.99,
      currency: 'EUR',
      role: 'payable',
      confirmed: true,
    });
    expect(
      (await deadlines.list(userA, '2027-07-01', '2027-07-31')).items.filter(
        (d) => d.documentId === docId
      )
    ).toEqual([]);
    expect((await deadlines.list(userB, '2027-01-01', '2027-12-31')).items).toEqual([]);

    // A value stored without a date column is read from its text; an unclear one is reported.
    await pool.query(
      `UPDATE document_field_values SET value_date = NULL,
              value_text = CASE field_storage_key WHEN 'global:kuendbar_bis' THEN 'zum 30.06.27'
                                                  ELSE 'drei Monate zum Ende' END
        WHERE document_id = $1 AND field_storage_key IN ('global:kuendbar_bis', 'global:vertragsende')`,
      [docId]
    );
    const reread = await deadlines.list(userA, '2027-01-01', '2027-12-31');
    expect(reread.items.filter((d) => d.documentId === docId).map((d) => d.date)).toEqual([
      '2027-06-30',
    ]);
    expect(reread.unreadable.filter((d) => d.documentId === docId)).toMatchObject([
      { fieldKey: 'vertragsende', role: 'term_end', text: 'drei Monate zum Ende' },
    ]);
    await expect(deadlines.list(userA, '2027-12-31', '2027-01-01')).rejects.toThrow();

    const people = new PersonScopeResolver(
      {
        loadForUser: (id: string) => Promise.resolve({ suspended: id === suspendedUser }),
      } as unknown as InstallationMembershipService,
      { resolveScope: () => Promise.resolve(null) } as unknown as AuthExtensionHooks
    );
    const feeds = new CalendarFeedService(new PgCalendarFeedRepository(pool), deadlines, people);
    const created = await feeds.create(userA);
    const token = /calendar\/([A-Za-z0-9_-]+)\.ics$/.exec(created.url ?? '')?.[1] ?? '';
    expect(token).toHaveLength(43);
    expect((await feeds.status(userA)).url).toBeNull();
    const stored = await pool.query<{ token_hash: string }>(
      'SELECT token_hash FROM calendar_feeds WHERE user_id = $1',
      [userA]
    );
    expect(stored.rows[0]?.token_hash).not.toContain(token);
    expect(await feeds.render('x'.repeat(43))).toBeNull();
    const renewed = await feeds.create(userA);
    expect(await feeds.render(token)).toBeNull();
    const renewedToken = /calendar\/([A-Za-z0-9_-]+)\.ics$/.exec(renewed.url ?? '')?.[1] ?? '';
    const ics = (await feeds.render(renewedToken)) ?? '';
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect((await feeds.status(userA)).lastFetchedAt).not.toBeNull();
    await feeds.revoke(userA);
    expect(await feeds.render(renewedToken)).toBeNull();

    // E-mail reminders: opt-in, once per deadline, retried after a failed send.
    const reminderRepo = new PgDeadlineReminderRepository(pool);
    const reminders = new DeadlineRemindersService(reminderRepo, deadlines, people);
    const mails: { to: string; subject: string; text: string }[] = [];
    const mailer = {
      configured: true,
      send: (m: { to: string; subject: string; text: string }) => {
        mails.push(m);
        return Promise.resolve();
      },
    };
    const failing = { configured: true, send: () => Promise.reject(new Error('smtp down')) };
    // 2027-06-16 08:00 Berlin: the notice deadline of 2027-06-30 is 14 days away.
    const morning = new Date('2027-06-16T06:00:00Z');
    expect(await reminders.runOnce(morning, mailer)).toBe(0);
    await reminderRepo.save(userA, { enabled: true, timeZone: null });
    expect(await reminders.runOnce(new Date('2027-06-16T04:00:00Z'), mailer)).toBe(0);
    await expect(reminders.runOnce(morning, failing)).resolves.toBe(0);
    expect(await reminders.runOnce(morning, mailer)).toBe(1);
    expect(mails).toHaveLength(1);
    expect(mails[0]?.to).toBe(`${userA}@example.test`);
    expect(mails[0]?.text).toContain('Kündbar bis 30.06.2027 (in 14 Tagen): Mobilfunkvertrag');
    expect(await reminders.runOnce(morning, mailer)).toBe(0);
    suspendedUser = userA;
    await reminderRepo.release(userA, [
      { documentId: docId, fieldKey: 'kuendbar_bis', date: '2027-06-30' },
    ]);
    expect(await reminders.runOnce(morning, mailer)).toBe(0);
    suspendedUser = '';
    await reminders.update(userA, { timeZone: 'America/New_York' });
    await expect(reminders.update(userA, { timeZone: 'Mond/Krater' })).rejects.toThrow();
    // Eight in Berlin is two in the morning in New York; the mail leaves at seven there.
    await reminderRepo.release(userA, [
      { documentId: docId, fieldKey: 'kuendbar_bis', date: '2027-06-30' },
    ]);
    await reminderRepo.save(userA, { enabled: true, timeZone: 'America/New_York' });
    expect(await reminders.runOnce(morning, mailer)).toBe(0);
    expect(await reminders.runOnce(new Date('2027-06-16T11:00:00Z'), mailer)).toBe(1);
    await reminderRepo.save(userA, { enabled: false, timeZone: null });
    await service.delete(userA, schema.id);
  });
});
