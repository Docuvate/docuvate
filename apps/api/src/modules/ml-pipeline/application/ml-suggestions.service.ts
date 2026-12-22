// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractedField, MlFieldSuggestionDto } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';

import { DocumentAuthorizationService } from '../../../shared/application/document-authorization.service.js';
import type { AuthorizationSubject } from '../../../shared/domain/authorization.js';
import { NotFoundError } from '../../../shared/domain/errors.js';
import {
  DOCUMENT_REPOSITORY,
  type DocumentRepository,
  EXTRACTION_FIELD_FEEDBACK_REPOSITORY,
  type ExtractionFieldFeedbackRepository,
} from '../../../shared/domain/ports.js';
import { globalFieldStorageKey } from '../../recognized-fields/domain/recognized-field.entity.js';
import { PgMlPipelineRepository } from '../infrastructure/pg-ml-pipeline.repository.js';

/** A person's decision on a suggestion. Only accepting writes a field. */
@Injectable()
export class MlSuggestionsService {
  constructor(
    private readonly repository: PgMlPipelineRepository,
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository,
    @Inject(EXTRACTION_FIELD_FEEDBACK_REPOSITORY)
    private readonly feedback: ExtractionFieldFeedbackRepository,
    private readonly authorization: DocumentAuthorizationService
  ) {}

  private async document(
    documentId: string,
    userId: string,
    subject: AuthorizationSubject,
    action: 'document:read' | 'document:write'
  ) {
    const document = await this.documents.findByIdForUser(documentId, userId);
    if (!document) throw new NotFoundError('Document');
    await this.authorization.assert(subject, action, document);
    return document;
  }

  async list(
    documentId: string,
    userId: string,
    subject: AuthorizationSubject
  ): Promise<MlFieldSuggestionDto[]> {
    await this.document(documentId, userId, subject, 'document:read');
    return this.repository.listPendingSuggestions(userId, documentId);
  }

  async decide(
    documentId: string,
    userId: string,
    subject: AuthorizationSubject,
    suggestionId: string,
    decision: 'accepted' | 'rejected'
  ): Promise<void> {
    await this.document(documentId, userId, subject, 'document:write');
    const suggestion = await this.repository.decideSuggestion(
      userId,
      documentId,
      suggestionId,
      decision
    );
    if (!suggestion) throw new NotFoundError('Suggestion');
    if (decision === 'rejected') return;

    const key = globalFieldStorageKey(suggestion.fieldKey);
    // Read again right before writing so a newer manual edit of another field survives.
    const document = await this.documents.findByIdForUser(documentId, userId);
    const fields = document?.extraction?.fields ?? [];
    const accepted: ExtractedField = {
      key,
      value: suggestion.value,
      confidence: 1,
      userConfirmed: true,
    };
    const [x0, y0, x1, y1] = suggestion.bbox;
    await this.feedback.upsertConfirmations(userId, [
      {
        documentId,
        fieldKey: key,
        value: suggestion.value,
        labelTagIds: [],
        fieldTagId: null,
        position: {
          source: 'user_region',
          page: suggestion.page,
          docCharStart: null,
          docCharEnd: null,
          bbox: { x0, y0, x1, y1 },
          blockIndexes: [],
        },
      },
    ]);
    await this.documents.updateForUser(documentId, userId, {
      extractionFields: fields.some((f) => f.key === key)
        ? fields.map((f) => (f.key === key ? { ...f, ...accepted } : f))
        : [...fields, accepted],
    });
  }
}
