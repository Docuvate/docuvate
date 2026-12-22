// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentExtractionDto, ExtractedField } from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';

import {
  EXTRACTION_FIELD_FEEDBACK_REPOSITORY,
  type ExtractionFieldFeedbackRepository,
  LABEL_FIELD_EXTRACTION_PORT,
  type LabelFieldExtractionPort,
  type SchemaFieldExtractionResult,
} from '../../../shared/domain/ports.js';
import type { SchemaRankingRequest } from '../../ml-pipeline/application/schema-ranker.service.js';
import { valueFitsFieldType } from '../../search/domain/normalize-field-value.js';
import type { RecognizedFieldEntity } from '../domain/recognized-field.entity.js';
import {
  globalFieldStorageKey,
  parseGlobalFieldStorageKey,
} from '../domain/recognized-field.entity.js';
import { PgSchemaFieldContextReader } from '../infrastructure/pg-schema-field-context.reader.js';

interface FieldAnswers {
  /** Fields recognition decides; the others are only proposed for review. */
  answered: RecognizedFieldEntity[];
  forReview: Set<string>;
  byKey: Map<string, ExtractedField>;
}

/** What recognition does with one answer. */
export function answerOutcome(
  row: ExtractedField | undefined,
  minConfidence: number
): 'found' | 'not_found' | 'below_threshold' {
  if (!row?.value.trim()) return 'not_found';
  return (row.confidence ?? 0) < minConfidence ? 'below_threshold' : 'found';
}

/**
 * Turns model output into field answers. Processing and the dry run for model comparisons share
 * this, so a comparison measures what processing would do.
 */
@Injectable()
export class FieldAnswersService {
  constructor(
    @Inject(LABEL_FIELD_EXTRACTION_PORT) private readonly extraction: LabelFieldExtractionPort,
    @Inject(EXTRACTION_FIELD_FEEDBACK_REPOSITORY)
    private readonly fieldFeedback: ExtractionFieldFeedbackRepository,
    private readonly schemaContext: PgSchemaFieldContextReader
  ) {}

  /** Null when the document has no layout blocks; then label search runs alone. */
  async rankingRequest(
    userId: string,
    documentId: string,
    extraction: DocumentExtractionDto,
    defs: RecognizedFieldEntity[],
    options: { withExamples: boolean } = { withExamples: true }
  ): Promise<SchemaRankingRequest | null> {
    const blocks = extraction.blocks ?? [];
    if (blocks.length === 0) return null;
    const keys = defs.map((d) => d.key);
    const [meanings, confirmed] = await Promise.all([
      this.schemaContext.meanings(userId, keys),
      options.withExamples ? this.schemaContext.confirmedValues(userId, keys, documentId) : [],
    ]);
    return {
      documentId,
      userId,
      blocks,
      pages: (extraction.layoutIrPages ?? []).map((p) => ({
        page: p.page,
        width: p.widthPt,
        height: p.heightPt,
      })),
      fields: defs.map((d) => ({
        key: d.key,
        label: d.label,
        fieldType: d.fieldType,
        ...meanings.get(d.key),
      })),
      confirmed,
    };
  }

  async answers(input: {
    userId: string;
    text: string;
    defs: RecognizedFieldEntity[];
    results: readonly SchemaFieldExtractionResult[] | null;
    withExamples?: boolean;
    /** Leaves out what a person corrected in this document. */
    excludeDocumentId?: string;
  }): Promise<FieldAnswers> {
    const { userId, text, defs, results } = input;
    // A value the ranker wants checked becomes a suggestion: the field keeps what it had.
    const forReview = new Set(
      (results ?? []).filter((r) => r.decision === 'review').map((r) => r.key)
    );
    // An answer that cannot be read as the field's type is no answer.
    const typeOf = new Map(defs.map((d) => [d.key, d.fieldType]));
    const fits = (row: { key: string; value: string }) =>
      valueFitsFieldType(row.value, typeOf.get(row.key) ?? 'text');
    const learned = new Map(
      (results ?? [])
        .filter(fits)
        .map((r) => [
          r.key,
          { key: r.key, value: r.value, confidence: r.confidence, abstained: r.abstained },
        ])
    );
    // Where the learned model abstains, label search answers as before, so no field loses a
    // value it had; the learned value wins wherever it is confident.
    const answered = defs.filter((d) => !forReview.has(d.key));
    const fallbackDefs = answered.filter((d) => {
      const own = learned.get(d.key);
      return !own || own.abstained || !own.value.trim();
    });
    const fallback =
      fallbackDefs.length === 0
        ? []
        : await this.extraction.extractLabelFields(
            text,
            'Dokument',
            fallbackDefs.map((d) => ({ key: d.key, label: d.label, fieldType: d.fieldType })),
            {
              examples:
                input.withExamples === false
                  ? []
                  : await this.correctionExamples(userId, defs, input.excludeDocumentId),
            }
          );
    const byKey = new Map<string, ExtractedField>();
    const fallbackKeys = new Set(fallbackDefs.map((d) => d.key));
    for (const { key, value, confidence } of learned.values()) {
      if (!fallbackKeys.has(key) && !forReview.has(key)) byKey.set(key, { key, value, confidence });
    }
    for (const row of fallback) if (fits(row)) byKey.set(row.key, row);
    return { answered, forReview, byKey };
  }

  private async correctionExamples(
    userId: string,
    defs: RecognizedFieldEntity[],
    excludeDocumentId: string | undefined
  ) {
    const examples = await this.fieldFeedback.listRecentForFieldKeys(
      userId,
      defs.flatMap((def) => [globalFieldStorageKey(def.key), def.key]),
      { limitPerField: 5, ...(excludeDocumentId ? { excludeDocumentId } : {}) }
    );
    return examples.flatMap((example) => {
      const fieldKey = parseGlobalFieldStorageKey(example.fieldKey) ?? example.fieldKey;
      const def = defs.find((row) => row.key === fieldKey);
      return def ? [{ ...example, fieldKey, label: def.label, fieldType: def.fieldType }] : [];
    });
  }
}
