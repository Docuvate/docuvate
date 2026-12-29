import { v4 as uuidv4 } from 'uuid';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildSyntheticUser } from '../../../../packages/testing/src/factories/index.js';
import { GlobalSearchUseCase } from '../../src/modules/search/application/global-search.use-case.js';
import {
  FIELD_TYPO_SEARCH_CORPUS,
  recallFieldAtK,
} from '../../src/modules/search/domain/field-typo-corpus.js';
import { replaceDocumentFieldValues } from '../../src/modules/search/infrastructure/document-field-value-index.js';
import { PgGlobalSearchRepository } from '../../src/modules/search/infrastructure/pg-global-search.repository.js';
import type { EmbeddingPort } from '../../src/shared/domain/ports.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';
import { insertSyntheticUser, newIsolationUserId } from './pg-test-isolation.js';

const noopEmbedding: EmbeddingPort = {
  embedTexts(texts: string[]) {
    return Promise.resolve({ embeddings: texts.map(() => []), model: 'noop' });
  },
};

describe('Global search field values (Testcontainers Postgres)', () => {
  const pool = getIntegrationPool();
  let useCase: GlobalSearchUseCase;
  let repo: PgGlobalSearchRepository;
  let userId: string;

  beforeAll(async () => {
    userId = newIsolationUserId();
    const user = buildSyntheticUser({ id: userId });
    const client = await pool.connect();
    try {
      await insertSyntheticUser(client, user);
    } finally {
      client.release();
    }
    repo = new PgGlobalSearchRepository(pool);
    useCase = new GlobalSearchUseCase(repo, noopEmbedding);

    await pool.query(
      `INSERT INTO recognized_field_definitions
       (id, user_id, field_key, label, field_type, sort_order, extract_for_all_documents)
       VALUES ($1,$2,'absender','Absender','text',0,true),
              ($3,$2,'betrag','Betrag','currency',1,true),
              ($4,$2,'rechnungsdatum','Rechnungsdatum','date',2,true),
              ($5,$2,'iban','IBAN','text',3,true),
              ($6,$2,'rechnungsnummer','Rechnungsnummer','text',4,true)
       ON CONFLICT DO NOTHING`,
      [uuidv4(), userId, uuidv4(), uuidv4(), uuidv4(), uuidv4()]
    );

    const docId = uuidv4();
    await pool.query(
      `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status, extracted_text, created_at, updated_at)
       VALUES ($1,$2,'r.pdf','Rechnung Nordwind GmbH','application/pdf','k/1','ready','text', now(), now())`,
      [docId, userId]
    );
    const acmeId = uuidv4();
    await pool.query(
      `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status, extracted_text, created_at, updated_at)
       VALUES ($1,$2,'i.pdf','Invoice Acme Corp','application/pdf','k/2','ready','text', now(), now())`,
      [acmeId, userId]
    );

    await replaceDocumentFieldValues(pool, docId, userId, [
      { key: 'global:absender', value: 'Nordwind GmbH' },
      { key: 'global:betrag', value: '12,50 €' },
      { key: 'global:rechnungsdatum', value: '15.03.2024' },
      { key: 'global:iban', value: 'DE89370400440532013000' },
      { key: 'global:rechnungsnummer', value: 'INV-2024-77' },
    ]);
    await replaceDocumentFieldValues(pool, acmeId, userId, [
      { key: 'global:absender', value: 'Acme Corp' },
      { key: 'global:betrag', value: 'EUR 99.00' },
      { key: 'global:rechnungsdatum', value: '2024-03-15' },
    ]);
  }, 120_000);

  afterAll(async () => {
    await closeIntegrationPool();
  });

  it('puts the document with the searched invoice number first', async () => {
    const add = async (title: string, text: string, number: string, date: string) => {
      const id = uuidv4();
      await pool.query(
        `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status, extracted_text, created_at, updated_at)
         VALUES ($1,$2,$3,$4,'application/pdf',$5,'ready',$6, now(), now())`,
        [id, userId, `${id}.pdf`, title, `k/${id}`, text]
      );
      await replaceDocumentFieldValues(pool, id, userId, [
        { key: 'global:rechnungsnummer', value: number },
        { key: 'global:rechnungsdatum', value: date },
      ]);
      return id;
    };
    // Only the text and the value of the scan hold the number; the others share "RE" and "2026".
    const scan = await add('Scan 7', 'Rechnungsnummer RE-2026-1041', 'RE-2026-1041', '12.11.2026');
    await add('Rechnung RE-2026-1098', 'RE-2026-1098 vom 10.12.2026', 'RE-2026-1098', '10.12.2026');
    await add('Rechnung 2026-117', 'RE 2026 zahlbar bis 30.12.2026', '2026-117', '21.10.2026');

    const result = await repo.search(userId, 'RE-2026-1041', { includeDocuments: true });

    expect(result.documents[0]?.id).toBe(scan);
    expect(result.documents[0]?.matchedFieldLabel).toBe('Rechnungsnummer');
  });

  it('finds currency field by digit-prefix query 1234 for stored 1.234,56', async () => {
    const amountDocId = uuidv4();
    await pool.query(
      `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status, extracted_text, created_at, updated_at)
       VALUES ($1,$2,'amount.pdf','Amount only field doc','application/pdf','k/amount','ready','no amount in ocr', now(), now())`,
      [amountDocId, userId]
    );
    await replaceDocumentFieldValues(pool, amountDocId, userId, [
      { key: 'global:betrag', value: '1.234,56' },
    ]);

    const res = await useCase.execute(userId, { q: '1234', types: 'documents', limit: 10 });
    const docs = res.groups.find((g) => g.type === 'documents')?.items ?? [];
    const hit = docs.find((item) => item.type === 'document' && item.id === amountDocId);
    expect(hit).toBeDefined();
    expect(hit?.type === 'document' ? hit.snippet : '').toMatch(/1\.234,56/);
  });

  it('field typo corpus recall@5 via GlobalSearchUseCase (HTTP-equivalent path)', async () => {
    let hits = 0;
    for (const c of FIELD_TYPO_SEARCH_CORPUS) {
      const res = await useCase.execute(userId, { q: c.query, types: 'documents', limit: 5 });
      const docs = res.groups.find((g) => g.type === 'documents')?.items ?? [];
      const mapped = docs
        .filter((item) => item.type === 'document')
        .map((item) => ({ title: item.title, snippet: item.snippet }));
      if (recallFieldAtK(mapped, c.expectedTitleNeedle, c.expectedValueNeedle, 5)) {
        hits += 1;
      }
    }
    const recall = hits / FIELD_TYPO_SEARCH_CORPUS.length;
     
    console.info(
      `field_typo_corpus_recall_at_5=${recall.toFixed(3)} n=${String(FIELD_TYPO_SEARCH_CORPUS.length)}`
    );
    expect(recall).toBeGreaterThanOrEqual(0.75);
  });
});
