// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DOCUMENT_REPOSITORY,
  FOLDER_REPOSITORY,
  OBJECT_STORAGE,
  TAXONOMY_REPOSITORY,
} from '../../../shared/domain/ports.js';
import { DeletionExtensionHooks } from '../../../shared/infrastructure/extensions/deletion-extension-hooks.js';
import { HandleDuplicateStackDocumentDeletedUseCase } from '../../duplicates/application/duplicate-stack.use-cases.js';
import { PgGlobalSearchRepository } from '../../search/infrastructure/pg-global-search.repository.js';
import { BulkDocumentsUseCase } from './bulk-documents.use-case.js';
import { DeleteDocumentUseCase } from './delete-document.use-case.js';

describe('deleting documents', () => {
  const calls: string[] = [];
  const step = <T>(name: string, value: T) =>
    vi.fn(() => {
      calls.push(name);
      return Promise.resolve(value);
    });
  const doc = { storageKey: 'k', previewStorageKey: null, archivedStorageKey: null };
  let hooks: DeletionExtensionHooks;
  let one: DeleteDocumentUseCase;
  let bulk: BulkDocumentsUseCase;

  beforeEach(async () => {
    calls.length = 0;
    // Vitest emits no decorator metadata, so the constructors get their arguments by hand.
    const module = await Test.createTestingModule({
      providers: [
        DeletionExtensionHooks,
        {
          provide: DOCUMENT_REPOSITORY,
          useValue: { deleteForUser: step('row', doc), deleteDocuments: step('rows', [doc]) },
        },
        { provide: OBJECT_STORAGE, useValue: { deleteObject: step('file', undefined) } },
        { provide: TAXONOMY_REPOSITORY, useValue: {} },
        { provide: FOLDER_REPOSITORY, useValue: {} },
        {
          provide: HandleDuplicateStackDocumentDeletedUseCase,
          useValue: { execute: step('stack', undefined) },
        },
        {
          provide: PgGlobalSearchRepository,
          useValue: { releaseDocumentVocabularyForDocuments: step('search', undefined) },
        },
        {
          provide: DeleteDocumentUseCase,
          useFactory: (...a: ConstructorParameters<typeof DeleteDocumentUseCase>) =>
            new DeleteDocumentUseCase(...a),
          inject: [
            DOCUMENT_REPOSITORY,
            OBJECT_STORAGE,
            HandleDuplicateStackDocumentDeletedUseCase,
            PgGlobalSearchRepository,
            DeletionExtensionHooks,
          ],
        },
        {
          provide: BulkDocumentsUseCase,
          useFactory: (...a: ConstructorParameters<typeof BulkDocumentsUseCase>) =>
            new BulkDocumentsUseCase(...a),
          inject: [
            DOCUMENT_REPOSITORY,
            TAXONOMY_REPOSITORY,
            FOLDER_REPOSITORY,
            OBJECT_STORAGE,
            PgGlobalSearchRepository,
            DeletionExtensionHooks,
          ],
        },
      ],
    }).compile();
    hooks = module.get(DeletionExtensionHooks);
    one = module.get(DeleteDocumentUseCase);
    bulk = module.get(BulkDocumentsUseCase);
  });

  it('works without an extension', async () => {
    await one.execute('d1', 'u1');
    expect(calls).toEqual(['stack', 'search', 'row', 'file']);
  });

  it('changes nothing when an extension refuses', async () => {
    const hook = vi.fn().mockRejectedValue(new Error('refused'));
    hooks.addBeforeDeletionHook(hook);
    await expect(one.execute('d1', 'u1')).rejects.toThrow('refused');
    await expect(
      bulk.execute('u1', { ids: ['d1', 'd2', 'd1'], bulk: { action: 'delete' } })
    ).rejects.toThrow('refused');
    expect(calls).toEqual([]);
    expect(hook.mock.calls).toEqual([
      [{ kind: 'documents', userId: 'u1', documentIds: ['d1'] }],
      [{ kind: 'documents', userId: 'u1', documentIds: ['d1', 'd2'] }],
    ]);
  });
});
