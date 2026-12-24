// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomUUID } from 'node:crypto';

import { BUILTIN_LABEL_SETS } from '@docuvate/contracts';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { PgDocumentRepository } from '../../src/modules/documents/infrastructure/pg-document.repository.js';
import { PgExtractionSchemaRepository } from '../../src/modules/extraction-schemas/infrastructure/pg-extraction-schema.repository.js';
import { PgLabelEmbeddingRepository } from '../../src/modules/labels/infrastructure/pg-label-embedding.repository.js';
import { LabelSetOffersService } from '../../src/modules/marketplace/application/label-set-offers.service.js';
import { MarketplaceService } from '../../src/modules/marketplace/application/marketplace.service.js';
import type { LabelSetMatch } from '../../src/modules/marketplace/domain/label-set-offer.js';
import {
  LabelSetMatcherClient,
  type MatchableLabelSet,
} from '../../src/modules/marketplace/infrastructure/label-set-matcher.client.js';
import type { LabelSetPaper } from '../../src/modules/marketplace/infrastructure/pg-label-set-papers.repository.js';
import { PgLabelSetPapersRepository } from '../../src/modules/marketplace/infrastructure/pg-label-set-papers.repository.js';
import { PgMarketplaceRepository } from '../../src/modules/marketplace/infrastructure/pg-marketplace.repository.js';
import { PgTaxonomyRepository } from '../../src/modules/taxonomy/infrastructure/pg-taxonomy.repository.js';
import { closeIntegrationPool, getIntegrationPool } from './pg-pool.js';

/** Every paper that says "Gehalt" is a payslip; the real model is tested in the worker. */
class WordMatcher extends LabelSetMatcherClient {
  broken = false;

  override match(papers: LabelSetPaper[], sets: MatchableLabelSet[]): Promise<LabelSetMatch[]> {
    if (this.broken) return Promise.reject(new Error('worker is away'));
    const set = sets.find((s) => s.id === 'personal');
    return Promise.resolve(
      papers
        .filter((p) => set && p.blocks.some((b) => b.text.includes('Gehalt')))
        .map((p) => ({
          documentId: p.documentId,
          setId: 'personal',
          label: 'Gehaltsabrechnung',
          probability: 0.97,
        }))
    );
  }
}

describe('label set offers (integration)', () => {
  const pool = getIntegrationPool();
  const taxonomy = new PgTaxonomyRepository(pool);
  const documents = new PgDocumentRepository(pool);
  const matcher = new WordMatcher();
  const offers = new LabelSetOffersService(
    taxonomy,
    new PgLabelEmbeddingRepository(pool),
    new PgLabelSetPapersRepository(pool),
    matcher,
    new MarketplaceService(
      new PgMarketplaceRepository(pool),
      new PgExtractionSchemaRepository(pool),
      taxonomy
    )
  );
  const users: string[] = [];
  let user = '';

  const add = async (owner: string, text: string) => {
    const id = randomUUID();
    await pool.query(
      `INSERT INTO documents (id, user_id, filename, title, mime_type, storage_key, status)
       VALUES ($1, $2, 'a.pdf', $3, 'application/pdf', 'k', 'ready')`,
      [id, owner, text]
    );
    await documents.saveExtraction(id, {
      text,
      fields: [],
      blocks: [{ page: 1, x: 0.1, y: 0.1, width: 0.5, height: 0.02, text }],
    });
    return id;
  };

  const newUser = async () => {
    const id = `offers-${randomUUID()}`;
    await pool.query(
      `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
       VALUES ($1, $1, $1 || '@example.com', true, now(), now())`,
      [id]
    );
    users.push(id);
    return id;
  };

  beforeAll(() => {
    expect(BUILTIN_LABEL_SETS.some((s) => s.id === 'personal')).toBe(true);
  });
  beforeEach(async () => {
    matcher.broken = false;
    user = await newUser();
  });
  afterAll(async () => {
    await pool.query(`DELETE FROM "user" WHERE id = ANY($1::text[])`, [users]);
    await closeIntegrationPool();
  });

  it('offers a set from the third fitting document on, and creates nothing before it is accepted', async () => {
    await add(user, 'Gehalt Januar');
    await add(user, 'Gehalt Februar');
    expect(await offers.list(user)).toEqual([]);
    await add(user, 'Gehalt März');
    await add(user, 'Etwas ganz anderes');
    const [offer, ...more] = await offers.list(user);
    expect(more).toEqual([]);
    expect(offer).toMatchObject({ setId: 'personal' });
    expect(offer.documents).toHaveLength(3);
    expect(await taxonomy.listTags(user)).toEqual([]);
    // Another workspace sees none of it.
    expect(await offers.list(await newUser())).toEqual([]);
  });

  it('accepting creates the labels of the set and suggests them, but assigns nothing', async () => {
    const ids = [];
    for (const month of ['Januar', 'Februar', 'März']) ids.push(await add(user, `Gehalt ${month}`));
    const other = await add(user, 'Etwas ganz anderes');
    const result = await offers.accept(user, 'personal');
    expect(result.suggested).toBe(3);
    const set = BUILTIN_LABEL_SETS.find((s) => s.id === 'personal');
    expect((await taxonomy.listTags(user)).map((t) => t.name).sort()).toEqual(
      set?.labels.map((l) => l.name).sort()
    );
    for (const id of ids) {
      const suggestions = await taxonomy.listSuggestions(id, user);
      expect(suggestions.map((s) => s.tag.name)).toEqual(['Gehaltsabrechnung']);
      expect(await taxonomy.listTagsForDocument(id)).toEqual([]);
    }
    expect(await taxonomy.listSuggestions(other, user)).toEqual([]);
    expect(await offers.list(user)).toEqual([]);
  });

  it('a declined set is not offered again', async () => {
    for (const month of ['Januar', 'Februar', 'März']) await add(user, `Gehalt ${month}`);
    await offers.dismiss(user, 'personal');
    expect(await offers.list(user)).toEqual([]);
  });

  it('a new document gets the label of an installed set, a labelled one is left alone', async () => {
    await offers.accept(user, 'personal');
    const fresh = await add(user, 'Gehalt April');
    await offers.suggestFor(user, fresh);
    expect(await taxonomy.listSuggestions(fresh, user)).toHaveLength(1);

    const labelled = await add(user, 'Gehalt Mai');
    const holiday = (await taxonomy.listTags(user)).find((t) => t.name === 'Urlaub');
    await pool.query(`INSERT INTO document_tags (document_id, tag_id) VALUES ($1, $2)`, [
      labelled,
      holiday?.id,
    ]);
    await offers.suggestFor(user, labelled);
    expect(await taxonomy.listSuggestions(labelled, user)).toEqual([]);
  });

  it('works without the worker: no offer, but an accepted set still arrives', async () => {
    for (const month of ['Januar', 'Februar', 'März']) await add(user, `Gehalt ${month}`);
    matcher.broken = true;
    expect(await offers.list(user)).toEqual([]);
    const result = await offers.accept(user, 'personal');
    expect(result.suggested).toBe(0);
    expect(result.created).toBeGreaterThan(0);
  });
});
