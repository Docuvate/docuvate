// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable, Logger } from '@nestjs/common';

import { DOCUMENT_REPOSITORY, type DocumentRepository } from '../../../shared/domain/ports.js';
import { ScheduleDuplicateDetectionUseCase } from '../../duplicates/application/schedule-duplicate-detection.use-case.js';
import { ApplyEmbeddingSuggestionsUseCase } from '../../labels/application/apply-embedding-suggestions.use-case.js';
import { ApplyLabelMatchingUseCase } from '../../labels/application/apply-label-matching.use-case.js';
import { LabelSetOffersService } from '../../marketplace/application/label-set-offers.service.js';
import { ApplyGlobalRecognizedFieldsUseCase } from '../../recognized-fields/application/apply-global-recognized-fields.use-case.js';
import type {
  DocumentPipelineContext,
  DocumentPipelineModule,
} from '../domain/document-pipeline.types.js';

@Injectable()
export class LabelMatchingDocumentPipelineStep implements DocumentPipelineModule {
  readonly descriptor = {
    id: 'label_matching' as const,
    labelDe: 'Label-Matching (Regeln)',
    descriptionDe: 'Schlüsselwort- und Regex-Regeln; auto-Zuweisung oder Vorschläge.',
    defaultEnabled: true,
    defaultOrder: 10,
  };

  constructor(private readonly applyLabelMatching: ApplyLabelMatchingUseCase) {}

  run(context: DocumentPipelineContext): Promise<void> {
    return this.applyLabelMatching.execute(context.documentId, context.userId, context.content);
  }
}

@Injectable()
export class EmbeddingSuggestionsDocumentPipelineStep implements DocumentPipelineModule {
  readonly descriptor = {
    id: 'embedding_suggestions' as const,
    labelDe: 'Label-Vorschläge (Embeddings)',
    descriptionDe: 'Ähnlichkeit zu bestehenden Labels; Vorschläge mit Konfidenz.',
    defaultEnabled: true,
    defaultOrder: 20,
  };

  private readonly logger = new Logger(EmbeddingSuggestionsDocumentPipelineStep.name);

  constructor(
    private readonly applyEmbeddingSuggestions: ApplyEmbeddingSuggestionsUseCase,
    private readonly labelSets: LabelSetOffersService
  ) {}

  async run(context: DocumentPipelineContext): Promise<void> {
    await this.applyEmbeddingSuggestions.execute(
      context.documentId,
      context.userId,
      context.content
    );
    try {
      // What people confirmed comes first; only without it the catalogue's descriptions decide.
      await this.labelSets.suggestFor(context.userId, context.documentId);
    } catch (error) {
      this.logger.warn(`No catalogue labels: ${error instanceof Error ? error.message : ''}`);
    }
  }
}

@Injectable()
export class GlobalRecognizedFieldsDocumentPipelineStep implements DocumentPipelineModule {
  readonly descriptor = {
    id: 'global_recognized_fields' as const,
    labelDe: 'Erkannte Felder (Katalog)',
    descriptionDe:
      'Katalog-Felder: sofort ohne Schwelle oder nach Qualitäts-Schwelle (Label-Konfidenz und/oder Pflicht-Labels).',
    defaultEnabled: true,
    defaultOrder: 30,
  };

  constructor(private readonly applyGlobalFields: ApplyGlobalRecognizedFieldsUseCase) {}

  run(context: DocumentPipelineContext): Promise<void> {
    return this.applyGlobalFields.execute(context.documentId, context.userId, {
      mlProfileRevision: context.mlProfileRevision,
    });
  }
}

@Injectable()
export class LabelAttachedFieldsDocumentPipelineStep implements DocumentPipelineModule {
  readonly descriptor = {
    id: 'label_attached_fields' as const,
    labelDe: 'Label-Felder (Archiv)',
    descriptionDe:
      'Veraltet — Feld-Extraktion läuft über den Katalog „Erkannte Felder“. Schritt bleibt für Kompatibilität leer.',
    defaultEnabled: true,
    defaultOrder: 40,
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- pipeline step interface
  run(_context: DocumentPipelineContext): Promise<void> {
    return Promise.resolve();
  }
}

@Injectable()
export class DuplicateDetectionDocumentPipelineStep implements DocumentPipelineModule {
  readonly descriptor = {
    id: 'duplicate_detection' as const,
    labelDe: 'Duplikat-Erkennung',
    descriptionDe: 'Hash- und Embedding-Kandidaten nach Verarbeitung.',
    defaultEnabled: true,
    defaultOrder: 50,
  };

  constructor(
    private readonly scheduleDuplicateDetection: ScheduleDuplicateDetectionUseCase,
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository
  ) {}

  async run(context: DocumentPipelineContext): Promise<void> {
    const doc = await this.documents.findByIdForUser(context.documentId, context.userId);
    if (!doc) {
      return;
    }
    await this.scheduleDuplicateDetection.execute(
      context.documentId,
      context.userId,
      doc.contentHash ?? null
    );
  }
}
