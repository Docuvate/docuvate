// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inject, Injectable } from '@nestjs/common';

import {
  DOCUMENT_REPOSITORY,
  type DocumentRepository,
  type FieldModel,
  type FieldModelCase,
  type FieldModelCatalogEntry,
  type FieldModelTrialPort,
  type FieldModelVerdict,
  RECOGNIZED_FIELD_REPOSITORY,
  type RecognizedFieldRepository,
} from '../../../shared/domain/ports.js';
import { SchemaRankerService } from '../../ml-pipeline/application/schema-ranker.service.js';
import {
  LEGACY_SCHEMA_RANKER,
  legacyBindings,
  ML_RELEASE_GATE,
  type MlReleaseGate,
  SCHEMA_RANKER_SLOT,
} from '../../ml-pipeline/domain/ml-pipeline.js';
import { WorkerMlCatalogClient } from '../../ml-pipeline/infrastructure/worker-ml-catalog.client.js';
import { parseGlobalFieldStorageKey } from '../domain/recognized-field.entity.js';
import { sameFieldValue } from '../domain/same-field-value.js';
import { PgFieldModelCaseReader } from '../infrastructure/pg-field-model-case.reader.js';
import { answerOutcome, FieldAnswersService } from './field-answers.service.js';
import { FieldGateDefaultsReader } from './field-gate-defaults.reader.js';

@Injectable()
export class FieldModelTrialService implements FieldModelTrialPort {
  constructor(
    @Inject(DOCUMENT_REPOSITORY) private readonly documents: DocumentRepository,
    @Inject(RECOGNIZED_FIELD_REPOSITORY) private readonly fieldDefs: RecognizedFieldRepository,
    private readonly gateDefaults: FieldGateDefaultsReader,
    private readonly fieldAnswers: FieldAnswersService,
    private readonly ranker: SchemaRankerService,
    private readonly catalog: WorkerMlCatalogClient,
    private readonly caseReader: PgFieldModelCaseReader,
    @Inject(ML_RELEASE_GATE) private readonly gate: MlReleaseGate
  ) {}

  async models(): Promise<FieldModelCatalogEntry[]> {
    const builtIn: FieldModelCatalogEntry = {
      implementationId: LEGACY_SCHEMA_RANKER,
      artifactId: null,
      artifactDigest: null,
      encoderSpaceId: null,
      releaseBlockers: [],
    };
    const catalog = await this.catalog.fetch();
    if (!catalog) return [builtIn];
    const others = catalog.schemaFieldRankers
      .filter((i) => i.implementationId !== LEGACY_SCHEMA_RANKER)
      .flatMap((i) =>
        i.artifacts.map((a): FieldModelCatalogEntry => {
          const model: FieldModel = {
            implementationId: i.implementationId,
            artifactId: a.artifactId,
            artifactDigest: a.digest,
            encoderSpaceId: catalog.encoderSpaceId,
          };
          const bindings = legacyBindings().map((b) =>
            b.slotId === SCHEMA_RANKER_SLOT ? { ...b, ...model } : b
          );
          return { ...model, releaseBlockers: this.gate.blockers(bindings, catalog) };
        })
      );
    return [builtIn, ...others];
  }

  cases(userId: string): Promise<FieldModelCase[]> {
    return this.caseReader.cases(userId);
  }

  async evaluate(input: {
    userId: string;
    documentId: string;
    schemaId: string;
    model: FieldModel;
    withExamples: boolean;
  }): Promise<{ verdicts: FieldModelVerdict[]; durationMs: number } | null> {
    const { userId, documentId, withExamples } = input;
    const [doc, allDefs, keys, gate] = await Promise.all([
      this.documents.findByIdForUser(documentId, userId),
      this.fieldDefs.listForUser(userId),
      this.caseReader.schemaFieldKeys(userId, input.schemaId),
      this.gateDefaults.read(userId),
    ]);
    const extraction = doc?.extraction;
    const defs = allDefs.filter((d) => keys.has(d.key));
    if (!extraction || defs.length === 0) return null;
    const request = await this.fieldAnswers.rankingRequest(userId, documentId, extraction, defs, {
      withExamples,
    });
    if (!request) return null;

    const started = performance.now();
    const results = await this.ranker.trial(input.model, request, withExamples);
    const answers = await this.fieldAnswers.answers({
      userId,
      text: extraction.text.trim(),
      defs,
      results,
      withExamples,
      excludeDocumentId: documentId,
    });
    const durationMs = Math.round(performance.now() - started);

    const best = new Map((results ?? []).map((r) => [r.key, r]));
    const verdicts = extraction.fields.flatMap((field): FieldModelVerdict[] => {
      if (field.userConfirmed !== true) return [];
      const def = defs.find((d) => d.key === parseGlobalFieldStorageKey(field.key));
      if (!def) return [];
      const top = best.get(def.key);
      const row = answers.byKey.get(def.key);
      const written =
        !answers.forReview.has(def.key) && answerOutcome(row, gate.minLabelConfidence) === 'found';
      return [
        {
          key: def.key,
          bestCorrect: top ? sameFieldValue(top.value, field.value, def.fieldType) : false,
          bestConfidence: top?.value.trim() ? (top.confidence ?? null) : null,
          written,
          writtenCorrect:
            written && row ? sameFieldValue(row.value, field.value, def.fieldType) : false,
        },
      ];
    });
    return { verdicts, durationMs };
  }
}
