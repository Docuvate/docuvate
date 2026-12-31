// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';
import type pg from 'pg';

import {
  DOCUMENT_REPOSITORY,
  type DocumentRepository,
  OBJECT_STORAGE,
  type ObjectStorage,
} from '../../../shared/domain/ports.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { DeletionExtensionHooks } from '../../../shared/infrastructure/extensions/deletion-extension-hooks.js';
import { HandleDuplicateStackDocumentDeletedUseCase } from '../../duplicates/application/duplicate-stack.use-cases.js';
import { PgGlobalSearchRepository } from '../../search/infrastructure/pg-global-search.repository.js';
import { deleteDocumentObjectKeys } from './delete-document-storage.js';
import { type DeletedBy, recordDocumentDeletions } from './record-document-deletions.js';

@Injectable()
export class DeleteDocumentUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
    private readonly handleDuplicateStackDeleted: HandleDuplicateStackDocumentDeletedUseCase,
    private readonly globalSearch: PgGlobalSearchRepository,
    private readonly deletionHooks: DeletionExtensionHooks,
    @Inject(PG_POOL) private readonly pool: pg.Pool
  ) {}

  async execute(id: string, userId: string, by: DeletedBy): Promise<void> {
    await this.deletionHooks.beforeDeletion({ kind: 'documents', userId, documentIds: [id] });
    await this.handleDuplicateStackDeleted.execute(userId, id);
    await this.globalSearch.releaseDocumentVocabularyForDocuments(userId, [id]);
    const doc = await this.documents.deleteForUser(id, userId);
    await recordDocumentDeletions(this.pool, userId, [id], by);
    await deleteDocumentObjectKeys(this.storage, doc);
  }
}
