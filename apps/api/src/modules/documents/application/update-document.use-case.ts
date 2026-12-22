// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { UpdateDocumentRequest } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';

import { NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import {
  DOCUMENT_REPOSITORY,
  type DocumentRepository,
  FOLDER_REPOSITORY,
  type FolderRepository,
  TAXONOMY_REPOSITORY,
  type TaxonomyRepository,
} from '../../../shared/domain/ports.js';
import { FieldValueTypeCheck } from '../../extraction-feedback/application/field-value-type-check.service.js';
import { RecordExtractionFieldCorrectionsUseCase } from '../../extraction-feedback/application/record-extraction-field-corrections.use-case.js';
import { ScheduleRecognizedFieldReextractionUseCase } from '../../recognized-fields/application/schedule-recognized-field-reextraction.use-case.js';
import { parseGlobalFieldStorageKey } from '../../recognized-fields/domain/recognized-field.entity.js';
import { SyncDocumentSearchIndexUseCase } from '../../search/application/sync-document-search-index.use-case.js';
import type { DocumentEntity } from '../domain/document.entity.js';
import { mergeDocumentPlacementPatch } from '../domain/document-placement.js';

interface UpdateDocumentResult {
  document: DocumentEntity;
  fieldCorrectionsRecorded: number;
  fieldConfirmationsRecorded: number;
}

@Injectable()
export class UpdateDocumentUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository,
    @Inject(TAXONOMY_REPOSITORY) private readonly taxonomy: TaxonomyRepository,
    @Inject(FOLDER_REPOSITORY) private readonly folders: FolderRepository,
    private readonly recordFieldCorrections: RecordExtractionFieldCorrectionsUseCase,
    private readonly scheduleFieldReextraction: ScheduleRecognizedFieldReextractionUseCase,
    private readonly syncSearchIndex: SyncDocumentSearchIndexUseCase,
    private readonly typeCheck: FieldValueTypeCheck
  ) {}

  async execute(
    id: string,
    userId: string,
    body: UpdateDocumentRequest,
    /** Set by automatic review, never by a request. */
    options: { automatic?: boolean } = {}
  ): Promise<UpdateDocumentResult> {
    const existing = await this.documents.findByIdForUser(id, userId);
    if (!existing) {
      throw new NotFoundError('Document');
    }

    const placementTouched = body.folderId !== undefined;
    const placement = placementTouched
      ? mergeDocumentPlacementPatch(
          { folderId: existing.folderId ?? null },
          { folderId: body.folderId }
        )
      : null;

    if (placement?.folderId) {
      const folder = await this.folders.findByIdForUser(placement.folderId, userId);
      if (!folder) throw new NotFoundError('Folder');
    }
    if (body.tagIds) {
      for (const tagId of body.tagIds) {
        const tag = await this.taxonomy.findTagByIdForUser(tagId, userId);
        if (!tag) throw new NotFoundError('Tag');
      }
    }
    if (body.title !== undefined && !body.title.trim()) {
      throw new ValidationError('Title cannot be empty');
    }

    let documentDate: Date | null | undefined;
    if (body.documentDate !== undefined) {
      documentDate =
        body.documentDate === null ? null : new Date(`${body.documentDate}T12:00:00.000Z`);
    }

    const previousFields = existing.extraction?.fields ?? [];
    let fieldCorrectionsRecorded = 0;
    let fieldConfirmationsRecorded = 0;
    if (body.extractionFields !== undefined) {
      if (!options.automatic) {
        await this.typeCheck.assertFits(userId, body.extractionFields, previousFields);
      }
      const feedback = await this.recordFieldCorrections.execute(
        id,
        userId,
        previousFields,
        body.extractionFields
      );
      fieldCorrectionsRecorded = feedback.correctionsRecorded;
      fieldConfirmationsRecorded = feedback.confirmationsRecorded;
      if (fieldCorrectionsRecorded > 0) {
        const changedKeys = [
          ...new Set(
            body.extractionFields.map((field) => {
              const bare = parseGlobalFieldStorageKey(field.key) ?? field.key;
              return bare.trim();
            })
          ),
        ].filter(Boolean);
        if (changedKeys.length > 0) {
          await this.scheduleFieldReextraction.execute(userId, changedKeys);
        }
      }
    }

    const document = await this.documents.updateForUser(id, userId, {
      title: body.title?.trim(),
      documentDate,
      notes: body.notes,
      folderId: placement ? placement.folderId : undefined,
      tagIds: body.tagIds,
      extractionFields: body.extractionFields,
      ...(options.automatic ? { automatic: true } : {}),
      extractionBlocks: body.extractionBlocks,
    });

    const searchMetaTouched =
      body.title !== undefined ||
      body.extractionFields !== undefined ||
      body.extractionBlocks !== undefined;
    if (searchMetaTouched) {
      await this.syncSearchIndex.execute(userId, id, {
        text: document.extraction?.text ?? '',
        title: document.title,
        filename: document.filename,
        blocks: document.extraction?.blocks,
      });
    }

    return { document, fieldCorrectionsRecorded, fieldConfirmationsRecorded };
  }
}
