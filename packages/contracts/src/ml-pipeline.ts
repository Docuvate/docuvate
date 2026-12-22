// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/** ML pipeline profiles: two presets composed of typed slot bindings (ADR 025). */

export const ML_FRAMEWORK_PRESETS = ['legacy', 'prism'] as const;
export type MlFrameworkPreset = (typeof ML_FRAMEWORK_PRESETS)[number];

export const ML_SLOT_IDS = [
  'schema-field-ranker',
  'text-extraction',
  'text-embedding',
  'label-suggestion',
  'generic-field-suggestion',
  'table-detection',
  'image-analysis',
  'search',
] as const;
export type MlSlotId = (typeof ML_SLOT_IDS)[number];

export const ML_CANDIDATE_MODES = ['off', 'shadow', 'review'] as const;
export type MlCandidateMode = (typeof ML_CANDIDATE_MODES)[number];

export interface MlSlotBindingDto {
  slotId: MlSlotId;
  implementationId: string;
  artifactId: string | null;
  artifactDigest: string | null;
  isOverride: boolean;
}

export interface MlArtifactDto {
  artifactId: string;
  digest: string;
  licenseCommercialUse: string;
  releaseStatus: string;
  calibrated: boolean;
  fixture: boolean;
}

export interface MlImplementationDto {
  implementationId: string;
  revision: string;
  needsArtifact: boolean;
  artifacts: MlArtifactDto[];
}

export interface MlSlotDto {
  slotId: MlSlotId;
  /** Locked slots have one implementation; choosing another is not offered. */
  locked: boolean;
  implementations: MlImplementationDto[];
}

export interface MlProfileDto {
  revision: number;
  preset: MlFrameworkPreset;
  note: string;
  createdAt: string | null;
  bindings: MlSlotBindingDto[];
}

export interface MlShadowStatsDto {
  revision: number;
  stage: string;
  runs: number;
  fields: number;
  accepted: number;
  review: number;
  avgDurationMs: number;
}

/** One schema-field model an administrator can choose: an implementation with its artifact. */
export interface MlRankerModelDto {
  implementationId: string;
  artifactId: string | null;
  artifactDigest: string | null;
  /** Why it may not be activated. Empty: it may. */
  releaseBlockers: string[];
}

export interface MlPipelineStateDto {
  stateVersion: number;
  activeRevision: number;
  candidateRevision: number | null;
  candidateMode: MlCandidateMode;
  experimentalEnabled: boolean;
  /** Null when the worker cannot be reached; only Legacy can be activated then. */
  catalogAvailable: boolean;
  slots: MlSlotDto[];
  rankerModels: MlRankerModelDto[];
  brokenArtifacts: Array<{ artifactId: string; reason: string }>;
  profiles: MlProfileDto[];
  runs: MlShadowStatsDto[];
}

export interface CreateMlProfileRequest {
  preset: MlFrameworkPreset;
  note?: string;
  overrides?: Array<{ slotId: string; implementationId: string; artifactId?: string }>;
  /** Artifact for preset bindings that need one. */
  artifactId?: string;
}

export interface MlProfileValidationDto {
  revision: number;
  /** Reasons the profile cannot run at all. */
  errors: string[];
  /** Additional reasons it may not be activated (it may still run in shadow or review). */
  releaseBlockers: string[];
}

export interface MlFieldSuggestionDto {
  id: string;
  fieldKey: string;
  value: string;
  confidence: number;
  page: number;
  bbox: [number, number, number, number];
  revision: number;
  implementationId: string;
}
