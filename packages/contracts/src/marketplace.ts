// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { AutomationTemplate } from './automation-templates.js';
import type { ExtractionSchemaIcon } from './extraction-schemas.js';
import type { LabelCatalogLabel, LabelSetEntry } from './label-catalog.js';
import type {
  SchemaCatalogCategory,
  SchemaCatalogEntry,
  SchemaCatalogField,
} from './schema-catalog.js';

export type MarketplaceKind = 'schema' | 'labels';
export type MarketplaceSource = 'builtin' | 'community';

/** A schema in the marketplace: shipped with Docuvate or published from a submission. */
export interface SchemaMarketEntryDto extends SchemaCatalogEntry {
  source: MarketplaceSource;
  /** Workspaces on this server that adopted it. */
  adoptions: number;
}

export interface LabelSetMarketEntryDto extends LabelSetEntry {
  source: MarketplaceSource;
  adoptions: number;
}

export interface MarketplaceDto {
  categories: SchemaCatalogCategory[];
  schemas: SchemaMarketEntryDto[];
  labelSets: LabelSetMarketEntryDto[];
}

/** The marketplace as everyone may see it: no adoption counts, which would tell how many use it. */
export interface PublicMarketplaceDto {
  categories: SchemaCatalogCategory[];
  schemas: Omit<SchemaMarketEntryDto, 'adoptions'>[];
  labelSets: Omit<LabelSetMarketEntryDto, 'adoptions'>[];
  automations: AutomationTemplate[];
}

export type MarketplaceSubmissionStatus = 'pending' | 'published' | 'rejected' | 'merged';

export interface MarketplaceSubmissionDto {
  id: string;
  kind: MarketplaceKind;
  name: string;
  description: string;
  icon: ExtractionSchemaIcon;
  category: string;
  tags: string[];
  /** Schema fields (kind `schema`). */
  fields: SchemaCatalogField[];
  /** Labels (kind `labels`). */
  labels: LabelCatalogLabel[];
  authorName: string;
  note: string;
  status: MarketplaceSubmissionStatus;
  /** Published entry this submission updates (a new version of it). */
  replacesEntryId: string | null;
  reviewNote: string;
  createdAt: string;
  reviewedAt: string | null;
}

export interface SubmitMarketplaceRequest {
  kind: MarketplaceKind;
  /** Kind `schema`: the workspace schema to share. */
  schemaId?: string;
  /** Kind `labels`: the workspace labels to share as a set. */
  labelIds?: string[];
  /** Kind `labels`: name, description and icon of the set. */
  name?: string;
  description?: string;
  icon?: ExtractionSchemaIcon;
  category: string;
  tags?: string[];
  authorName?: string;
  note?: string;
  replacesEntryId?: string;
}

/** A rejection explains itself: the person who submitted reads the note. */
export const MARKETPLACE_REJECTION_MIN_LENGTH = 10;

export interface ReviewMarketplaceSubmissionRequest {
  decision: 'publish' | 'reject';
  /** Required for `reject`. */
  note?: string;
}

export interface AdoptLabelSetRequest {
  /** Names of the labels to adopt; omitted means all labels of the set. */
  labels?: string[];
}

/** A label set of the marketplace that fits documents of the workspace. */
export interface LabelSetOfferDto {
  setId: string;
  name: string;
  icon: ExtractionSchemaIcon;
  description: string;
  labels: string[];
  /** The documents it fits, each with the label it would get suggested. */
  documents: { documentId: string; label: string }[];
}

export interface AcceptLabelSetOfferResultDto extends AdoptLabelSetResultDto {
  /** Documents that received a suggestion. */
  suggested: number;
}

export interface AdoptLabelSetResultDto {
  created: number;
  /** Existing labels that received the set's description because theirs was empty. */
  updated: number;
  skipped: number;
}
