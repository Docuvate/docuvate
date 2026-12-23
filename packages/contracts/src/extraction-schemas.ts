// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { SchemaFieldRole } from './field-roles.js';

/** Field value types an extraction schema can declare (same set the field extractor supports). */
export const EXTRACTION_SCHEMA_FIELD_TYPES = ['text', 'date', 'number', 'currency'] as const;
export type ExtractionSchemaFieldType = (typeof EXTRACTION_SCHEMA_FIELD_TYPES)[number];

export const EXTRACTION_SCHEMA_ICONS = [
  'receipt',
  'zap',
  'file-signature',
  'shield',
  'truck',
  'wallet',
  'wrench',
  'file-text',
  'landmark',
  'house',
  'gauge',
  'car',
  'heart-pulse',
  'package',
  'building-2',
  'hand-coins',
  'shopping-cart',
  'hammer',
  'calendar-clock',
  'briefcase',
  'flame',
  'receipt-euro',
] as const;
export type ExtractionSchemaIcon = (typeof EXTRACTION_SCHEMA_ICONS)[number];

export const EXTRACTION_SCHEMA_LIMITS = {
  nameMax: 80,
  descriptionMax: 500,
  fieldsMax: 60,
  examplesMax: 20,
  exampleMax: 200,
  noteMax: 200,
} as const;

/** One field of a schema; publishing a version turns it into a recognized field. */
export interface ExtractionSchemaFieldDefinition {
  key: string;
  label: string;
  fieldType: ExtractionSchemaFieldType;
  required: boolean;
  /** What the field means, in the words a colleague would understand. */
  description: string;
  /** Values that are this field. */
  positiveExamples: string[];
  /** Values that look similar but are not this field. */
  negativeExamples: string[];
  showInFilter: boolean;
  /** What the value stands for (due date, notice deadline, amount to pay); type stays separate. */
  role?: SchemaFieldRole | null;
}

export interface ExtractionSchemaDefinition {
  fields: ExtractionSchemaFieldDefinition[];
  /** Documents with any of these labels use the schema; empty = every document. */
  labelIds: string[];
}

export interface ExtractionSchemaVersionDto {
  version: number;
  note: string;
  createdAt: string;
  definition: ExtractionSchemaDefinition;
}

export interface ExtractionSchemaDto {
  id: string;
  name: string;
  description: string;
  icon: ExtractionSchemaIcon;
  /** Working copy; changes here do nothing until published. */
  draft: ExtractionSchemaDefinition;
  /** Published version that drives recognition; null while only a draft exists. */
  activeVersion: number | null;
  /** True when the draft differs from the active version. */
  hasUnpublishedChanges: boolean;
  versions: ExtractionSchemaVersionDto[];
  /** Documents that carry one of the schema's labels (all documents when no label is set). */
  documentCount: number;
  /** Marketplace entry and version the schema was adopted from or last updated to. */
  catalog: { id: string; version: number } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateExtractionSchemaRequest {
  name: string;
  description?: string;
  icon?: ExtractionSchemaIcon;
  draft?: ExtractionSchemaDefinition;
  /** Marketplace entry this schema is adopted from. */
  catalog?: { id: string; version: number };
}

export interface UpdateExtractionSchemaRequest {
  name?: string;
  description?: string;
  icon?: ExtractionSchemaIcon;
  draft?: ExtractionSchemaDefinition;
  /** Marketplace version the draft now matches (after taking an update). */
  catalogVersion?: number;
}

export interface PublishExtractionSchemaRequest {
  note?: string;
}

export interface ActivateExtractionSchemaVersionRequest {
  version: number;
}

/** One cell of a data view: the value as Docuvate holds it now, or as it was published. */
export interface DataViewCellDto {
  text: string;
  numeric: number | null;
  date: string | null;
  confidence: number | null;
  /** A person confirmed or corrected this value. */
  confirmed: boolean;
}

export interface DataViewRowDto {
  documentId: string;
  title: string;
  /** Field key to cell; a missing key means the document has no value for that field. */
  values: Record<string, DataViewCellDto>;
  /** Latest published revision of this document for the schema; null when never published. */
  publishedRevision: number | null;
  /** True when current values differ from the latest published revision. */
  changedSincePublished: boolean;
}

export type DataViewLayer = 'current' | 'published';

/**
 * How well extraction works for one schema field, measured on human decisions only: a confirmed
 * value was right as extracted, a corrected one was wrong, an added one was missed.
 */
export interface SchemaFieldQualityDto {
  key: string;
  label: string;
  /** Documents of the schema with a value for this field now. */
  withValue: number;
  confirmed: number;
  corrected: number;
  added: number;
  /** confirmed / (confirmed + corrected); null without reviewed values. */
  accuracy: number | null;
  /** withValue / documents. */
  coverage: number | null;
}

export interface SchemaQualityDto {
  schemaId: string;
  schemaVersion: number;
  documents: number;
  truncated: boolean;
  fields: SchemaFieldQualityDto[];
}

export interface DataViewDto {
  schemaId: string;
  schemaName: string;
  /** Active schema version whose fields form the columns. */
  schemaVersion: number;
  layer: DataViewLayer;
  columns: {
    key: string;
    label: string;
    fieldType: ExtractionSchemaFieldType;
    required: boolean;
  }[];
  rows: DataViewRowDto[];
  /** True when more documents match than the view returned. */
  truncated: boolean;
}

export interface DataRevisionDto {
  revision: number;
  schemaVersion: number;
  publishedAt: string;
  values: Record<string, DataViewCellDto>;
}

export interface PublishDataRowsRequest {
  documentIds: string[];
}

export interface PublishDataRowsResponse {
  /** Documents that got a new revision; unchanged documents are skipped. */
  published: { documentId: string; revision: number }[];
  unchanged: string[];
}

/** Values below this confidence wait for a person. */
export const FIELD_REVIEW_CONFIDENCE = 0.85;

/** Current values of many documents at once (`GET /field-values`). */
export interface DocumentFieldValuesPageDto {
  items: {
    documentId: string;
    pageCount: number | null;
    fields: {
      key: string;
      value: string;
      confidence: number | null;
      userConfirmed: boolean;
    }[];
  }[];
  /** Pass as `after` for the next page; null on the last one. */
  nextAfter: string | null;
}
