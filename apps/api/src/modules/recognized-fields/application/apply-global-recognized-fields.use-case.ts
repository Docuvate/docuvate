// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  DocumentExtractionDto,
  ExtractedField,
  RecognizedFieldExtractionOutcome,
} from '@docuvate/contracts';
import { Inject, Injectable, Logger } from '@nestjs/common';

import {
  DOCUMENT_REPOSITORY,
  type DocumentRepository,
  EXTRACTION_FIELD_FEEDBACK_REPOSITORY,
  type ExtractionFieldFeedbackRepository,
  RECOGNIZED_FIELD_REPOSITORY,
  type RecognizedFieldRepository,
  TAXONOMY_REPOSITORY,
  type TaxonomyRepository,
} from '../../../shared/domain/ports.js';
import { mergeExtractedFields } from '../../document-pipeline/domain/merge-extracted-fields.js';
import {
  SchemaRankerService,
  type SchemaRanking,
  type SchemaRankingRequest,
} from '../../ml-pipeline/application/schema-ranker.service.js';
import { valueFitsFieldType } from '../../search/domain/normalize-field-value.js';
import { eInvoiceFieldValue } from '../domain/e-invoice-field-value.js';
import { evaluateFieldExtractionGate } from '../domain/field-extraction-gate.js';
import type { RecognizedFieldEntity } from '../domain/recognized-field.entity.js';
import {
  globalFieldStorageKey,
  parseGlobalFieldStorageKey,
} from '../domain/recognized-field.entity.js';
import { resolveFieldExtractionGateConfig } from '../domain/resolve-field-extraction-gate.js';
import { PgRecognizedFieldExtractionAttemptRepository } from '../infrastructure/pg-recognized-field-extraction-attempt.repository.js';
import { answerOutcome, FieldAnswersService } from './field-answers.service.js';
import { FieldGateDefaultsReader } from './field-gate-defaults.reader.js';

interface ApplyGlobalRecognizedFieldsOptions {
  scopeDefinitionIds?: readonly string[];
  /** ML profile revision pinned when the job was enqueued; the active one when absent. */
  mlProfileRevision?: number;
}

@Injectable()
export class ApplyGlobalRecognizedFieldsUseCase {
  private readonly logger = new Logger(ApplyGlobalRecognizedFieldsUseCase.name);

  constructor(
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository,
    @Inject(RECOGNIZED_FIELD_REPOSITORY) private readonly fieldDefs: RecognizedFieldRepository,
    @Inject(TAXONOMY_REPOSITORY) private readonly taxonomy: TaxonomyRepository,
    private readonly gateDefaults: FieldGateDefaultsReader,
    @Inject(EXTRACTION_FIELD_FEEDBACK_REPOSITORY)
    private readonly fieldFeedback: ExtractionFieldFeedbackRepository,
    private readonly attempts: PgRecognizedFieldExtractionAttemptRepository,
    private readonly answers: FieldAnswersService,
    private readonly ranker: SchemaRankerService
  ) {}

  /** The pinned ranker's answers; null without layout blocks or without the worker endpoint. */
  private async rankFields(
    userId: string,
    documentId: string,
    extraction: DocumentExtractionDto,
    defs: RecognizedFieldEntity[],
    mlProfileRevision: number | undefined
  ): Promise<{ request: SchemaRankingRequest; ranking: SchemaRanking } | null> {
    const request = await this.answers.rankingRequest(userId, documentId, extraction, defs);
    if (!request) return null;
    const ranking = await this.ranker.rank(request, mlProfileRevision);
    return ranking.results ? { request, ranking } : null;
  }

  /** Fields an e-invoice answers itself; its data counts, not what its page looks like. */
  private async statedValues(
    documentId: string,
    userId: string,
    defs: RecognizedFieldEntity[]
  ): Promise<Map<string, ExtractedField>> {
    const invoice = await this.documents.findEInvoiceForUser(documentId, userId);
    const stated = new Map<string, ExtractedField>();
    for (const def of invoice ? defs : []) {
      const value = invoice && eInvoiceFieldValue(invoice, def);
      if (value) stated.set(def.key, { key: def.key, value, confidence: 1 });
    }
    return stated;
  }

  async execute(
    documentId: string,
    userId: string,
    options: ApplyGlobalRecognizedFieldsOptions = {}
  ): Promise<void> {
    const doc = await this.documents.findByIdForUser(documentId, userId);
    if (!doc) {
      return;
    }
    const extraction = doc.extraction;
    if (!extraction?.text.trim()) {
      return;
    }
    const text = extraction.text.trim();

    const allDefs = await this.fieldDefs.listForUser(userId);
    if (allDefs.length === 0) {
      return;
    }

    const scope = options.scopeDefinitionIds ? new Set(options.scopeDefinitionIds) : null;
    const scopedDefs = scope ? allDefs.filter((def) => scope.has(def.id)) : allDefs;

    const gateDefaults = await this.gateDefaults.read(userId);

    const assignedTags = await this.taxonomy.listTagsForDocument(documentId);
    const suggestions = await this.taxonomy.listSuggestions(documentId, userId);
    const labelContext = {
      assignedTagIds: assignedTags.map((t) => t.id),
      assignedNonInboxTagIds: assignedTags.filter((t) => !t.isInbox).map((t) => t.id),
      suggestions: suggestions.map((s) => ({
        tagId: s.tag.id,
        confidence: s.confidence ?? 0,
        isInbox: s.tag.isInbox,
      })),
    };

    const defsToExtract: RecognizedFieldEntity[] = [];
    const attemptRows: {
      documentId: string;
      fieldDefinitionId: string;
      outcome: RecognizedFieldExtractionOutcome;
      confidence: number | null;
    }[] = [];

    for (const def of scopedDefs) {
      if (def.extractForAllDocuments) {
        defsToExtract.push(def);
        continue;
      }
      const gateConfig = resolveFieldExtractionGateConfig(def, gateDefaults);
      if (!evaluateFieldExtractionGate(labelContext, gateConfig)) {
        attemptRows.push({
          documentId,
          fieldDefinitionId: def.id,
          outcome: 'not_applicable',
          confidence: null,
        });
        continue;
      }
      defsToExtract.push(def);
    }

    if (attemptRows.length > 0) {
      await this.attempts.upsertMany(userId, attemptRows);
    }

    if (defsToExtract.length === 0) {
      return;
    }

    await this.attempts.upsertMany(
      userId,
      defsToExtract.map((def) => ({
        documentId,
        fieldDefinitionId: def.id,
        outcome: 'pending',
        confidence: null,
      }))
    );

    const correctedFieldKeys = new Set(
      await this.fieldFeedback.listCorrectedFieldKeysForDocument(userId, documentId)
    );
    const defsEligibleForExtract = defsToExtract.filter((def) => {
      const storageKey = globalFieldStorageKey(def.key);
      return !correctedFieldKeys.has(storageKey) && !correctedFieldKeys.has(def.key);
    });
    if (defsEligibleForExtract.length === 0) {
      await this.attempts.upsertMany(
        userId,
        defsToExtract.map((def) => ({
          documentId,
          fieldDefinitionId: def.id,
          outcome: 'not_applicable',
          confidence: null,
        }))
      );
      return;
    }

    try {
      const stated = doc.eInvoiceAvailable
        ? await this.statedValues(documentId, userId, defsEligibleForExtract)
        : new Map<string, ExtractedField>();
      const defsToRead = defsEligibleForExtract.filter((def) => !stated.has(def.key));
      const learned =
        defsToRead.length > 0
          ? await this.rankFields(
              userId,
              documentId,
              extraction,
              defsToRead,
              options.mlProfileRevision
            )
          : null;
      const read = await this.answers.answers({
        userId,
        text,
        defs: defsToRead,
        results: learned?.ranking.results ?? null,
      });
      const { forReview } = read;
      const answered = [
        ...defsEligibleForExtract.filter((def) => stated.has(def.key)),
        ...read.answered,
      ];
      const extractedByKey = new Map([...read.byKey, ...stated]);

      // Read again: a person may have edited or confirmed values while the models ran.
      const latest = await this.documents.findByIdForUser(documentId, userId);
      const existing = latest?.extraction?.fields ?? extraction.fields;
      const confirmedKeys = new Set(
        existing
          .filter((f) => f.userConfirmed === true)
          .map((f) => parseGlobalFieldStorageKey(f.key) ?? f.key)
      );
      const patches: ExtractedField[] = [];
      const storageKeysToClear = new Set<string>();
      const finalAttempts: {
        documentId: string;
        fieldDefinitionId: string;
        outcome: RecognizedFieldExtractionOutcome;
        confidence: number | null;
      }[] = [];

      for (const def of answered) {
        // A confirmed value is neither replaced nor cleared by recognition.
        if (confirmedKeys.has(def.key)) {
          finalAttempts.push({
            documentId,
            fieldDefinitionId: def.id,
            outcome: 'found',
            confidence: 1,
          });
          continue;
        }
        const proposal = extractedByKey.get(def.key);
        // A name proposed for a date or an amount is no value of that field.
        const row =
          proposal && valueFitsFieldType(proposal.value, def.fieldType) ? proposal : undefined;
        const outcome = answerOutcome(row, gateDefaults.minLabelConfidence);
        if (!row || outcome !== 'found') {
          finalAttempts.push({
            documentId,
            fieldDefinitionId: def.id,
            outcome,
            confidence: outcome === 'below_threshold' ? (row?.confidence ?? 0) : null,
          });
          storageKeysToClear.add(globalFieldStorageKey(def.key));
          storageKeysToClear.add(def.key);
          continue;
        }
        const confidence = row.confidence ?? 0;
        const storageKey = globalFieldStorageKey(row.key);
        if (correctedFieldKeys.has(storageKey) || correctedFieldKeys.has(row.key)) {
          continue;
        }
        patches.push({
          key: storageKey,
          value: row.value.trim(),
          confidence,
        });
        finalAttempts.push({
          documentId,
          fieldDefinitionId: def.id,
          outcome: 'found',
          confidence,
        });
      }

      for (const def of defsEligibleForExtract.filter((d) => forReview.has(d.key))) {
        finalAttempts.push({
          documentId,
          fieldDefinitionId: def.id,
          outcome: confirmedKeys.has(def.key) ? 'found' : 'below_threshold',
          confidence: null,
        });
      }
      await this.attempts.upsertMany(userId, finalAttempts);

      if (learned) {
        const current = new Map(
          existing.map((f) => [parseGlobalFieldStorageKey(f.key) ?? f.key, f.value])
        );
        const protectedKeys = new Set([
          ...confirmedKeys,
          ...[...correctedFieldKeys].map((k) => parseGlobalFieldStorageKey(k) ?? k),
        ]);
        await this.ranker.suggest(
          learned.request,
          learned.ranking,
          (learned.ranking.results ?? []).filter(
            (r) => r.decision === 'review' && !protectedKeys.has(r.key)
          )
        );
        await this.ranker.runCandidate(learned.request, current, protectedKeys);
      }

      const clearedFields =
        storageKeysToClear.size === 0
          ? existing
          : existing.filter(
              (field) =>
                !storageKeysToClear.has(field.key) &&
                !storageKeysToClear.has(parseGlobalFieldStorageKey(field.key) ?? field.key)
            );

      if (patches.length === 0) {
        if (clearedFields !== existing) {
          await this.documents.updateForUser(documentId, userId, {
            extractionFields: clearedFields,
            automatic: true,
          });
        }
        return;
      }

      const nextFields = mergeExtractedFields(clearedFields, patches);
      if (nextFields === existing) {
        return;
      }

      await this.documents.updateForUser(documentId, userId, {
        extractionFields: nextFields,
        automatic: true,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Recognized field extraction failed: ${message}`);
      await this.attempts.upsertMany(
        userId,
        defsEligibleForExtract.map((def) => ({
          documentId,
          fieldDefinitionId: def.id,
          outcome: 'not_found',
          confidence: null,
        }))
      );
    }
  }
}
