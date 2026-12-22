// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractionBlock, MlSlotBindingDto } from '@docuvate/contracts';
import { Inject, Injectable, Logger } from '@nestjs/common';

import {
  type ConfirmedFieldValue,
  type FieldModel,
  LABEL_FIELD_EXTRACTION_PORT,
  type LabelFieldDefinitionInput,
  type LabelFieldExtractionPort,
  MlPlanUnavailableError,
  type SchemaFieldExtractionResult,
  type SchemaFieldMeaning,
  type WorkerPageSize,
} from '../../../shared/domain/ports.js';
import { ResolveFeatureFlagsUseCase } from '../../feature-flags/application/resolve-feature-flags.use-case.js';
import {
  LEGACY_SCHEMA_RANKER,
  type ResolvedBinding,
  SCHEMA_RANKER_SLOT,
} from '../domain/ml-pipeline.js';
import {
  type MlRunWrite,
  type MlSuggestionWrite,
  PgMlPipelineRepository,
} from '../infrastructure/pg-ml-pipeline.repository.js';

/** Upper end of the example budgets the research measured. */
const EXEMPLARS_PER_FIELD = 50;

export interface SchemaRankingRequest {
  documentId: string;
  userId: string;
  blocks: ExtractionBlock[];
  pages: WorkerPageSize[];
  fields: (LabelFieldDefinitionInput & Partial<SchemaFieldMeaning>)[];
  /** Confirmed values as the incumbent ranker takes them. */
  confirmed: ConfirmedFieldValue[];
}

interface PinnedRanker {
  revision: number;
  binding: ResolvedBinding;
}

export interface SchemaRanking extends PinnedRanker {
  /** Null when the worker has no schema-field endpoint. */
  results: SchemaFieldExtractionResult[] | null;
}

function ranker(bindings: readonly ResolvedBinding[]): ResolvedBinding | undefined {
  return bindings.find((b) => b.slotId === SCHEMA_RANKER_SLOT);
}

/** Runs the ranker a job is pinned to, and the candidate beside it without writing values. */
@Injectable()
export class SchemaRankerService {
  private readonly logger = new Logger(SchemaRankerService.name);

  constructor(
    private readonly repository: PgMlPipelineRepository,
    @Inject(LABEL_FIELD_EXTRACTION_PORT) private readonly worker: LabelFieldExtractionPort,
    private readonly featureFlags: ResolveFeatureFlagsUseCase
  ) {}

  /** The revision to pin on a job created now. */
  async activeRevision(): Promise<number> {
    return (await this.repository.readState()).activeRevision;
  }

  private async pinned(revision: number): Promise<PinnedRanker | null> {
    const profile = await this.repository.findProfile(revision);
    const binding = profile && ranker(profile.bindings);
    return binding ? { revision, binding } : null;
  }

  private call(
    binding: MlSlotBindingDto & { encoderSpaceId: string | null },
    request: SchemaRankingRequest,
    confirmed: ConfirmedFieldValue[]
  ): Promise<SchemaFieldExtractionResult[] | null> {
    if (binding.implementationId === LEGACY_SCHEMA_RANKER) {
      // Exactly the request the incumbent always received.
      return this.worker.extractSchemaFields(request.blocks, request.fields, confirmed);
    }
    return this.worker.extractSchemaFields(request.blocks, request.fields, confirmed, {
      plan: {
        implementationId: binding.implementationId,
        artifactId: binding.artifactId,
        artifactDigest: binding.artifactDigest,
        encoderSpaceId: binding.encoderSpaceId,
      },
      pages: request.pages,
    });
  }

  private async confirmedFor(
    binding: ResolvedBinding,
    request: SchemaRankingRequest
  ): Promise<ConfirmedFieldValue[]> {
    if (binding.implementationId === LEGACY_SCHEMA_RANKER) return request.confirmed;
    return this.repository.exemplars(
      request.userId,
      request.fields.map((f) => f.key),
      request.documentId,
      EXEMPLARS_PER_FIELD
    );
  }

  /**
   * Answers of exactly this model, for comparisons. Nothing is recorded and nothing replaces an
   * unavailable model. `request.confirmed` decides whether examples are used.
   */
  async trial(
    model: FieldModel,
    request: SchemaRankingRequest,
    withExamples: boolean
  ): Promise<SchemaFieldExtractionResult[] | null> {
    const binding: ResolvedBinding = {
      ...model,
      slotId: SCHEMA_RANKER_SLOT,
      isOverride: false,
    };
    return this.call(
      binding,
      request,
      withExamples ? await this.confirmedFor(binding, request) : []
    );
  }

  async rank(request: SchemaRankingRequest, revision?: number): Promise<SchemaRanking> {
    const active = revision ?? (await this.activeRevision());
    const pinned = (await this.pinned(active)) ?? (await this.pinned(0));
    if (!pinned) throw new Error('the built-in legacy profile is missing');
    const started = Date.now();
    if (pinned.binding.implementationId !== LEGACY_SCHEMA_RANKER) {
      try {
        const results = await this.call(
          pinned.binding,
          request,
          await this.confirmedFor(pinned.binding, request)
        );
        await this.record(request, pinned, 'active', results, started);
        return { ...pinned, results };
      } catch (error: unknown) {
        if (!(error instanceof MlPlanUnavailableError)) throw error;
        this.logger.warn(`Pinned ranker unavailable, using Legacy: ${error.message}`);
        const fallback = await this.pinned(0);
        if (!fallback) throw error;
        const results = await this.call(fallback.binding, request, request.confirmed);
        await this.record(request, fallback, 'fallback', results, started, error.message);
        return { ...fallback, results };
      }
    }
    const results = await this.call(pinned.binding, request, request.confirmed);
    await this.record(request, pinned, 'active', results, started);
    return { ...pinned, results };
  }

  /**
   * Shadow and review never write a field. A failure here is logged and recorded, and leaves the
   * active result untouched. `protectedKeys` hold values a person decided.
   */
  async runCandidate(
    request: SchemaRankingRequest,
    currentValues: ReadonlyMap<string, string>,
    protectedKeys: ReadonlySet<string>
  ): Promise<void> {
    try {
      const state = await this.repository.readState();
      if (state.candidateMode === 'off' || state.candidateRevision === null) return;
      const flags = await this.featureFlags.execute(request.userId);
      if (!flags.experimentalResearchModels) return;
      const pinned = await this.pinned(state.candidateRevision);
      if (!pinned) return;
      const started = Date.now();
      let results: SchemaFieldExtractionResult[] | null;
      try {
        results = await this.call(
          pinned.binding,
          request,
          await this.confirmedFor(pinned.binding, request)
        );
      } catch (error: unknown) {
        if (!(error instanceof MlPlanUnavailableError)) throw error;
        await this.record(request, pinned, state.candidateMode, [], started, error.message);
        return;
      }
      await this.record(request, pinned, state.candidateMode, results, started);
      if (state.candidateMode !== 'review') return;
      await this.suggest(
        request,
        pinned,
        (results ?? []).filter(
          (r) => !protectedKeys.has(r.key) && currentValues.get(r.key) !== r.value.trim()
        )
      );
    } catch (error: unknown) {
      this.logger.warn(
        `Candidate ranker failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /** Stores answers that carry evidence; anything without a box is dropped. */
  async suggest(
    request: SchemaRankingRequest,
    pinned: PinnedRanker,
    results: readonly SchemaFieldExtractionResult[]
  ): Promise<void> {
    const rows = results.flatMap((r): MlSuggestionWrite[] =>
      r.value.trim() && r.decision !== 'none' && r.page !== undefined && r.bbox
        ? [
            {
              fieldKey: r.key,
              value: r.value.trim(),
              confidence: r.confidence ?? 0,
              page: r.page,
              bbox: r.bbox,
              revision: pinned.revision,
              implementationId: pinned.binding.implementationId,
            },
          ]
        : []
    );
    await this.repository.upsertSuggestions(request.userId, request.documentId, rows);
  }

  private async record(
    request: SchemaRankingRequest,
    pinned: PinnedRanker,
    stage: MlRunWrite['stage'],
    results: readonly SchemaFieldExtractionResult[] | null,
    started: number,
    reason: string | null = null
  ): Promise<void> {
    const rows = results ?? [];
    await this.repository.insertRun({
      documentId: request.documentId,
      userId: request.userId,
      revision: pinned.revision,
      stage,
      implementationId: pinned.binding.implementationId,
      artifactDigest: pinned.binding.artifactDigest,
      reason,
      fieldsTotal: request.fields.length,
      accepted: rows.filter((r) => !r.abstained && r.value.trim()).length,
      review: rows.filter((r) => r.decision === 'review').length,
      durationMs: Date.now() - started,
    });
  }
}
