// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type CreateMlProfileRequest,
  ML_SLOT_IDS,
  type MlArtifactDto,
  type MlFrameworkPreset,
  type MlImplementationDto,
  type MlRankerModelDto,
  type MlSlotBindingDto,
  type MlSlotDto,
  type MlSlotId,
} from '@docuvate/contracts';

export const SCHEMA_RANKER_SLOT: MlSlotId = 'schema-field-ranker';
export const LEGACY_SCHEMA_RANKER = 'legacy.schema-fields';
const PRISM_DEFAULT_RANKER = 'prism.fusion';

/** Slots without a second implementation today. Shown as locked, never as a choice. */
const SHARED_IMPLEMENTATIONS: Record<Exclude<MlSlotId, 'schema-field-ranker'>, string> = {
  'text-extraction': 'shared.user-ocr-engine',
  'text-embedding': 'shared.multilingual-e5-small-384',
  'label-suggestion': 'shared.e5-tfidf',
  'generic-field-suggestion': 'shared.field-suggestions',
  'table-detection': 'shared.table-engine',
  'image-analysis': 'shared.image-analysis',
  search: 'shared.hybrid-search',
};

export interface MlWorkerCatalog {
  encoderSpaceId: string;
  schemaFieldRankers: MlImplementationDto[];
  brokenArtifacts: { artifactId: string; reason: string }[];
}

export interface ResolvedBinding extends MlSlotBindingDto {
  /** Embedding space the artifact belongs to; pinned with the artifact. */
  encoderSpaceId: string | null;
}

export function legacyBindings(): ResolvedBinding[] {
  return ML_SLOT_IDS.map((slotId) => ({
    slotId,
    implementationId:
      slotId === 'schema-field-ranker' ? LEGACY_SCHEMA_RANKER : SHARED_IMPLEMENTATIONS[slotId],
    artifactId: null,
    artifactDigest: null,
    encoderSpaceId: null,
    isOverride: false,
  }));
}

export function slotCatalog(catalog: MlWorkerCatalog | null): MlSlotDto[] {
  return ML_SLOT_IDS.map((slotId) => {
    const implementations =
      slotId === 'schema-field-ranker'
        ? (catalog?.schemaFieldRankers ?? [
            {
              implementationId: LEGACY_SCHEMA_RANKER,
              revision: '',
              needsArtifact: false,
              artifacts: [],
            },
          ])
        : [
            {
              implementationId: SHARED_IMPLEMENTATIONS[slotId],
              revision: '',
              needsArtifact: false,
              artifacts: [],
            },
          ];
    return { slotId, locked: slotId !== 'schema-field-ranker', implementations };
  });
}

/**
 * Turns a preset plus overrides into one binding per slot. Nothing is chosen silently: an
 * implementation that needs an artifact must have it named.
 */
export function resolveBindings(
  request: CreateMlProfileRequest,
  catalog: MlWorkerCatalog | null
): { bindings: ResolvedBinding[]; errors: string[] } {
  const errors: string[] = [];
  const overrides = new Map<string, { implementationId: string; artifactId?: string }>();
  for (const override of request.overrides ?? []) {
    if (override.slotId !== SCHEMA_RANKER_SLOT) {
      errors.push(`Slot ${override.slotId} is locked and cannot be overridden`);
    } else {
      overrides.set(override.slotId, override);
    }
  }
  const presetRanker = presetImplementation(request.preset);
  const bindings = legacyBindings().map((binding): ResolvedBinding => {
    if (binding.slotId !== SCHEMA_RANKER_SLOT) return binding;
    const override = overrides.get(binding.slotId);
    const implementationId = override?.implementationId ?? presetRanker;
    const isOverride = implementationId !== presetRanker;
    if (implementationId === LEGACY_SCHEMA_RANKER) {
      return { ...binding, implementationId, isOverride };
    }
    const implementation = catalog?.schemaFieldRankers.find(
      (i) => i.implementationId === implementationId
    );
    if (!catalog || !implementation) {
      errors.push(
        catalog
          ? `Unknown implementation ${implementationId}`
          : 'The worker catalog is not reachable'
      );
      return { ...binding, implementationId, isOverride };
    }
    const wanted = override?.artifactId ?? request.artifactId;
    const artifact = implementation.artifacts.find((a) => a.artifactId === wanted);
    if (!artifact) {
      errors.push(
        wanted
          ? `Artifact ${wanted} is not installed or does not fit ${implementationId}`
          : `${implementationId} needs an artifact`
      );
      return { ...binding, implementationId, isOverride };
    }
    return {
      ...binding,
      implementationId,
      isOverride,
      artifactId: artifact.artifactId,
      artifactDigest: artifact.digest,
      encoderSpaceId: catalog.encoderSpaceId,
    };
  });
  return { bindings, errors };
}

function presetImplementation(preset: MlFrameworkPreset): string {
  return preset === 'prism' ? PRISM_DEFAULT_RANKER : LEGACY_SCHEMA_RANKER;
}

/** Why stored bindings cannot run on this worker now. Empty means they can. */
export function runtimeErrors(
  bindings: readonly ResolvedBinding[],
  catalog: MlWorkerCatalog | null
): string[] {
  const ranker = bindings.find((b) => b.slotId === SCHEMA_RANKER_SLOT);
  if (!ranker) return ['The profile has no schema-field ranker'];
  if (ranker.implementationId === LEGACY_SCHEMA_RANKER) return [];
  if (!catalog) return ['The worker catalog is not reachable'];
  if (ranker.encoderSpaceId !== catalog.encoderSpaceId) {
    return ['The worker now uses another embedding space'];
  }
  const artifact = findArtifact(ranker, catalog);
  return artifact ? [] : [`Artifact ${ranker.artifactId ?? '?'} is missing or has changed`];
}

function findArtifact(
  binding: ResolvedBinding,
  catalog: MlWorkerCatalog
): MlArtifactDto | undefined {
  return catalog.schemaFieldRankers
    .find((i) => i.implementationId === binding.implementationId)
    ?.artifacts.find(
      (a) => a.artifactId === binding.artifactId && a.digest === binding.artifactDigest
    );
}

/** Every installed schema-field model; the built-in one first and always available. */
export function rankerModels(
  catalog: MlWorkerCatalog | null,
  gate: MlReleaseGate
): (MlRankerModelDto & { encoderSpaceId: string | null })[] {
  const builtIn = {
    implementationId: LEGACY_SCHEMA_RANKER,
    artifactId: null,
    artifactDigest: null,
    encoderSpaceId: null,
    releaseBlockers: [],
  };
  if (!catalog) return [builtIn];
  const others = catalog.schemaFieldRankers
    .filter((i) => i.implementationId !== LEGACY_SCHEMA_RANKER)
    .flatMap((i) =>
      i.artifacts.map((a) => {
        const model = {
          implementationId: i.implementationId,
          artifactId: a.artifactId,
          artifactDigest: a.digest,
          encoderSpaceId: catalog.encoderSpaceId,
        };
        const bindings = legacyBindings().map((b) =>
          b.slotId === SCHEMA_RANKER_SLOT ? { ...b, ...model } : b
        );
        return { ...model, releaseBlockers: gate.blockers(bindings, catalog) };
      })
    );
  return [builtIn, ...others];
}

/** Decides whether a binding may produce values in production. */
export interface MlReleaseGate {
  blockers(bindings: readonly ResolvedBinding[], catalog: MlWorkerCatalog | null): string[];
}

export const ML_RELEASE_GATE = Symbol('ML_RELEASE_GATE');

export const PRODUCTION_RELEASE_GATE: MlReleaseGate = {
  blockers(bindings, catalog) {
    const ranker = bindings.find((b) => b.slotId === SCHEMA_RANKER_SLOT);
    if (!ranker || ranker.implementationId === LEGACY_SCHEMA_RANKER) return [];
    const artifact = catalog && findArtifact(ranker, catalog);
    if (!artifact) return ['The artifact cannot be inspected'];
    const out: string[] = [];
    if (artifact.fixture) out.push('Test fixture artifacts can never be released');
    if (artifact.licenseCommercialUse !== 'verified') {
      out.push('Commercial use of the artifact is not verified');
    }
    if (artifact.releaseStatus !== 'approved') out.push('The artifact is not approved for release');
    if (!artifact.calibrated) out.push('The artifact has no acceptance calibration');
    return out;
  },
};
