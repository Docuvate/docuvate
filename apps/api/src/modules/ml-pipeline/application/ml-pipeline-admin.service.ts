// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  CreateMlProfileRequest,
  MlCandidateMode,
  MlPipelineStateDto,
  MlProfileValidationDto,
} from '@docuvate/contracts';
import { Inject, Injectable } from '@nestjs/common';

import { ConflictError, NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import { ResolveFeatureFlagsUseCase } from '../../feature-flags/application/resolve-feature-flags.use-case.js';
import { SetTenantFeatureFlagOverrideUseCase } from '../../feature-flags/application/set-tenant-feature-flag-override.use-case.js';
import {
  ML_RELEASE_GATE,
  type MlReleaseGate,
  rankerModels,
  resolveBindings,
  runtimeErrors,
  slotCatalog,
} from '../domain/ml-pipeline.js';
import {
  type MlState,
  PgMlPipelineRepository,
  type StoredProfile,
} from '../infrastructure/pg-ml-pipeline.repository.js';
import { WorkerMlCatalogClient } from '../infrastructure/worker-ml-catalog.client.js';

/** Installation-wide profile lifecycle: draft, validate, shadow/review, activate, roll back. */
@Injectable()
export class MlPipelineAdminService {
  constructor(
    private readonly repository: PgMlPipelineRepository,
    private readonly catalog: WorkerMlCatalogClient,
    private readonly featureFlags: ResolveFeatureFlagsUseCase,
    private readonly setFeatureFlag: SetTenantFeatureFlagOverrideUseCase,
    @Inject(ML_RELEASE_GATE) private readonly releaseGate: MlReleaseGate
  ) {}

  async state(userId: string): Promise<MlPipelineStateDto> {
    const [state, profiles, catalog, flags, runs] = await Promise.all([
      this.repository.readState(),
      this.repository.listProfiles(),
      this.catalog.fetch(),
      this.featureFlags.execute(userId),
      this.repository.runStats(),
    ]);
    return {
      stateVersion: state.version,
      activeRevision: state.activeRevision,
      candidateRevision: state.candidateRevision,
      candidateMode: state.candidateMode,
      experimentalEnabled: flags.experimentalResearchModels,
      catalogAvailable: catalog !== null,
      slots: slotCatalog(catalog),
      rankerModels: rankerModels(catalog, this.releaseGate).map((m) => ({
        implementationId: m.implementationId,
        artifactId: m.artifactId,
        artifactDigest: m.artifactDigest,
        releaseBlockers: m.releaseBlockers,
      })),
      brokenArtifacts: catalog?.brokenArtifacts ?? [],
      profiles,
      runs,
    };
  }

  /** Saves a new immutable revision. It changes nothing until activated. */
  async createProfile(
    userId: string,
    request: CreateMlProfileRequest
  ): Promise<MlProfileValidationDto> {
    const catalog = await this.catalog.fetch();
    const { bindings, errors } = resolveBindings(request, catalog);
    if (errors.length > 0) throw new ValidationError(errors.join('; '));
    const revision = await this.repository.insertProfile(
      request.preset,
      request.note?.trim() ?? '',
      bindings,
      userId
    );
    return this.validate(revision);
  }

  private async profile(revision: number): Promise<StoredProfile> {
    const profile = await this.repository.findProfile(revision);
    if (!profile) throw new NotFoundError('ML profile');
    return profile;
  }

  async validate(revision: number): Promise<MlProfileValidationDto> {
    const profile = await this.profile(revision);
    const catalog = await this.catalog.fetch();
    const errors = runtimeErrors(profile.bindings, catalog);
    return {
      revision,
      errors,
      releaseBlockers:
        errors.length === 0 ? this.releaseGate.blockers(profile.bindings, catalog) : [],
    };
  }

  private async save(
    userId: string,
    next: Omit<MlState, 'version'>,
    expectedVersion: number
  ): Promise<void> {
    if (!(await this.repository.updateState(next, expectedVersion, userId))) {
      throw new ConflictError();
    }
  }

  private async current(expectedVersion: number): Promise<MlState> {
    const state = await this.repository.readState();
    if (state.version !== expectedVersion) throw new ConflictError();
    return state;
  }

  async setCandidate(
    userId: string,
    revision: number | null,
    mode: MlCandidateMode,
    expectedVersion: number,
    /** Turns the research models on for the administrator's own workspace, and only there. */
    enableHere = false
  ): Promise<void> {
    const state = await this.current(expectedVersion);
    if (mode !== 'off') {
      if (revision === null) throw new ValidationError('A candidate revision is required');
      const { errors } = await this.validate(revision);
      if (errors.length > 0) throw new ValidationError(errors.join('; '));
      const flags = await this.featureFlags.execute(userId);
      if (!flags.experimentalResearchModels) {
        if (!enableHere) {
          throw new ValidationError('Shadow and review need the experimental research models flag');
        }
        await this.setFeatureFlag.execute({
          tenantId: userId,
          flag: 'experimentalResearchModels',
          enabled: true,
        });
      }
    }
    await this.save(
      userId,
      {
        activeRevision: state.activeRevision,
        candidateRevision: mode === 'off' ? null : revision,
        candidateMode: mode,
      },
      expectedVersion
    );
  }

  /** Also the rollback: activate an earlier revision, or 0 for the built-in Legacy preset. */
  async activate(userId: string, revision: number, expectedVersion: number): Promise<void> {
    const state = await this.current(expectedVersion);
    const { errors, releaseBlockers } = await this.validate(revision);
    const reasons = [...errors, ...releaseBlockers];
    if (reasons.length > 0) throw new ValidationError(reasons.join('; '));
    const clearsCandidate = state.candidateRevision === revision;
    await this.save(
      userId,
      {
        activeRevision: revision,
        candidateRevision: clearsCandidate ? null : state.candidateRevision,
        candidateMode: clearsCandidate ? 'off' : state.candidateMode,
      },
      expectedVersion
    );
  }
}
