// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';

import {
  LABEL_EMBEDDING_REPOSITORY,
  type LabelEmbeddingRepository,
  TAXONOMY_REPOSITORY,
  type TaxonomyRepository,
} from '../../../shared/domain/ports.js';
import { PgSetupRepository } from '../infrastructure/pg-setup.repository.js';
import { SetupService } from './setup.service.js';

/** Stubs need only what a test uses. */
async function service(input: { documents?: object; embeddings?: object; taxonomy?: object }) {
  const moduleRef = await Test.createTestingModule({
    providers: [
      {
        provide: SetupService,
        useFactory: (
          documents: PgSetupRepository,
          embeddings: LabelEmbeddingRepository,
          taxonomy: TaxonomyRepository
        ) => new SetupService(documents, embeddings, taxonomy),
        inject: [PgSetupRepository, LABEL_EMBEDDING_REPOSITORY, TAXONOMY_REPOSITORY],
      },
      { provide: PgSetupRepository, useValue: input.documents ?? {} },
      { provide: LABEL_EMBEDDING_REPOSITORY, useValue: input.embeddings ?? {} },
      { provide: TAXONOMY_REPOSITORY, useValue: input.taxonomy ?? {} },
    ],
  }).compile();
  return moduleRef.get(SetupService);
}

describe('SetupService', () => {
  it("never reads another person's document", async () => {
    const ownReady = vi.fn().mockResolvedValue(['mine']);
    const getDocumentEmbedding = vi.fn().mockResolvedValue(null);
    const setup = await service({
      documents: { ownReady, adoptedSchemas: () => Promise.resolve([]) },
      embeddings: { getDocumentEmbedding },
    });
    const plan = await setup.proposals('me', ['mine', 'theirs']);
    expect(ownReady).toHaveBeenCalledWith('me', ['mine', 'theirs']);
    expect(getDocumentEmbedding.mock.calls).toEqual([['mine']]);
    expect(plan.unknown).toEqual(['mine']);
  });

  it('takes existing labels, also in another spelling, and creates the others', async () => {
    const tags = [{ id: 't0', name: 'Rechnungen' }];
    const createTag = vi.fn((_user: string, name: string) => {
      const tag = { id: `t${String(tags.length)}`, name };
      return Promise.resolve(tag);
    });
    const setup = await service({ taxonomy: { listTags: () => Promise.resolve(tags), createTag } });
    const labels = await setup.labels('me', [
      { name: 'Rechnung' },
      { name: ' Eingangsrechnung ', color: '#ff0000' },
      { name: 'Ausgangsrechnung' },
      { name: 'Ausgangsrechnung' },
    ]);
    expect(labels.map((l) => l.id)).toEqual(['t0', 't1', 't2', 't2']);
    expect(createTag).toHaveBeenCalledTimes(2);
    expect(createTag).toHaveBeenCalledWith('me', 'Eingangsrechnung', {
      color: '#ff0000',
      description: '',
    });
  });
});
