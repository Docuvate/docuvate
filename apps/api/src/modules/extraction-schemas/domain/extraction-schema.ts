// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  EXTRACTION_SCHEMA_FIELD_TYPES,
  EXTRACTION_SCHEMA_ICONS,
  EXTRACTION_SCHEMA_LIMITS,
  type ExtractionSchemaDefinition,
  type ExtractionSchemaFieldDefinition,
  type ExtractionSchemaIcon,
  fieldRoleFitsType,
  SCHEMA_FIELD_ROLE_LABELS,
  SCHEMA_FIELD_ROLES,
  type SchemaFieldRole,
} from '@docuvate/contracts';

import { ValidationError } from '../../../shared/domain/errors.js';

export interface ExtractionSchemaVersionRecord {
  version: number;
  note: string;
  createdAt: string;
  definition: ExtractionSchemaDefinition;
}

export interface ExtractionSchemaRecord {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  icon: ExtractionSchemaIcon;
  draft: ExtractionSchemaDefinition;
  activeVersion: number | null;
  versions: ExtractionSchemaVersionRecord[];
  /** Set when the schema was adopted from the marketplace. */
  catalog: { id: string; version: number } | null;
  documentCount: number;
  createdAt: string;
  updatedAt: string;
}

export const EMPTY_DEFINITION: ExtractionSchemaDefinition = { fields: [], labelIds: [] };

function normalizeSchemaFieldKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
}

function cleanList(values: readonly string[], label: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const value = raw.trim();
    if (!value || seen.has(value)) continue;
    if (value.length > EXTRACTION_SCHEMA_LIMITS.exampleMax) {
      throw new ValidationError(`Beispiel für „${label}" ist zu lang`);
    }
    seen.add(value);
    out.push(value);
  }
  if (out.length > EXTRACTION_SCHEMA_LIMITS.examplesMax) {
    throw new ValidationError(`Zu viele Beispiele für „${label}"`);
  }
  return out;
}

export function normalizeSchemaName(raw: string): string {
  const name = raw.trim();
  if (!name) throw new ValidationError('Name des Schemas fehlt');
  if (name.length > EXTRACTION_SCHEMA_LIMITS.nameMax) {
    throw new ValidationError('Name des Schemas ist zu lang');
  }
  return name;
}

export function normalizeSchemaDescription(raw: string | undefined): string {
  const description = (raw ?? '').trim();
  if (description.length > EXTRACTION_SCHEMA_LIMITS.descriptionMax) {
    throw new ValidationError('Beschreibung ist zu lang');
  }
  return description;
}

export function normalizeSchemaIcon(raw: string | undefined): ExtractionSchemaIcon {
  const match = EXTRACTION_SCHEMA_ICONS.find((icon) => icon === raw);
  return match ?? 'file-text';
}

function normalizeField(field: ExtractionSchemaFieldDefinition): ExtractionSchemaFieldDefinition {
  const label = field.label.trim();
  if (!label) throw new ValidationError('Jedes Feld braucht einen Namen');
  const key = normalizeSchemaFieldKey(field.key || label);
  if (!key) throw new ValidationError(`Feldschlüssel für „${label}" ist ungültig`);
  const fieldType = EXTRACTION_SCHEMA_FIELD_TYPES.find((type) => type === field.fieldType);
  if (!fieldType) throw new ValidationError(`Feldtyp für „${label}" ist ungültig`);
  const description = field.description.trim();
  if (description.length > EXTRACTION_SCHEMA_LIMITS.descriptionMax) {
    throw new ValidationError(`Beschreibung für „${label}" ist zu lang`);
  }
  return {
    key,
    label,
    fieldType,
    required: field.required,
    description,
    positiveExamples: cleanList(field.positiveExamples, label),
    negativeExamples: cleanList(field.negativeExamples, label),
    showInFilter: field.showInFilter,
    role: normalizeFieldRole(field.role, fieldType, label),
  };
}

/** The role is optional and must fit the type (a date role needs a date field). */
function normalizeFieldRole(
  raw: string | null | undefined,
  fieldType: ExtractionSchemaFieldDefinition['fieldType'],
  label: string
): SchemaFieldRole | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const role = SCHEMA_FIELD_ROLES.find((r) => r === raw);
  if (!role) throw new ValidationError(`Rolle für „${label}" ist ungültig`);
  if (!fieldRoleFitsType(role, fieldType)) {
    throw new ValidationError(
      `Die Rolle „${SCHEMA_FIELD_ROLE_LABELS[role]}" passt nicht zum Typ von „${label}"`
    );
  }
  return role;
}

/** Validates and canonicalizes a definition; throws on duplicates or out-of-range input. */
export function normalizeSchemaDefinition(
  definition: ExtractionSchemaDefinition
): ExtractionSchemaDefinition {
  if (definition.fields.length > EXTRACTION_SCHEMA_LIMITS.fieldsMax) {
    throw new ValidationError('Zu viele Felder in einem Schema');
  }
  const fields = definition.fields.map(normalizeField);
  const keys = new Set<string>();
  for (const field of fields) {
    if (keys.has(field.key)) {
      throw new ValidationError(`Feldschlüssel „${field.key}" kommt doppelt vor`);
    }
    keys.add(field.key);
  }
  const labelIds = [...new Set(definition.labelIds.map((id) => id.trim()).filter(Boolean))];
  return { fields, labelIds };
}

export function definitionsEqual(
  a: ExtractionSchemaDefinition,
  b: ExtractionSchemaDefinition
): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function activeDefinition(
  schema: ExtractionSchemaRecord
): ExtractionSchemaDefinition | null {
  if (schema.activeVersion === null) return null;
  return schema.versions.find((v) => v.version === schema.activeVersion)?.definition ?? null;
}

/**
 * Field keys that another active schema already uses with a different type. The same key with the
 * same type is shared: "beginn" means the same in a contract and in an insurance policy.
 */
export function conflictingKeys(
  definition: ExtractionSchemaDefinition,
  others: readonly ExtractionSchemaDefinition[]
): string[] {
  const used = others.flatMap((other) => other.fields);
  return definition.fields
    .filter((f) => used.some((u) => u.key === f.key && u.fieldType !== f.fieldType))
    .map((f) => f.key);
}

interface RecognizedFieldPlan {
  key: string;
  label: string;
  fieldType: ExtractionSchemaFieldDefinition['fieldType'];
  extractForAllDocuments: boolean;
  gateLabelIds: string[];
  gateLabelMatch: 'any' | 'all';
  minLabelConfidence: number | null;
  confidenceGateEnabled: boolean | null;
  showInFilter: boolean;
}

interface ExistingRecognizedField extends RecognizedFieldPlan {
  sortOrder: number;
}

/**
 * The recognized-field catalog after `next` replaces `previous` for one schema.
 * Fields outside the schema stay as they are; the schema's fields follow the labels of every
 * active schema that uses them (`others` are the active definitions of the other schemas).
 */
export function planRecognizedFields(
  current: readonly ExistingRecognizedField[],
  previous: ExtractionSchemaDefinition | null,
  next: ExtractionSchemaDefinition | null,
  others: readonly ExtractionSchemaDefinition[] = []
): RecognizedFieldPlan[] {
  const drop = new Set<string>([
    ...(previous?.fields.map((f) => f.key) ?? []),
    ...(next?.fields.map((f) => f.key) ?? []),
  ]);
  const kept: RecognizedFieldPlan[] = [...current]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .filter((field) => !drop.has(field.key))
    .map((field) => ({
      key: field.key,
      label: field.label,
      fieldType: field.fieldType,
      extractForAllDocuments: field.extractForAllDocuments,
      gateLabelIds: field.gateLabelIds,
      gateLabelMatch: field.gateLabelMatch,
      minLabelConfidence: field.minLabelConfidence,
      confidenceGateEnabled: field.confidenceGateEnabled,
      showInFilter: field.showInFilter,
    }));
  const users = next ? [next, ...others] : others;
  const added = [...drop].flatMap<RecognizedFieldPlan>((key) => {
    const owners = users.filter((d) => d.fields.some((f) => f.key === key));
    const field = owners.at(0)?.fields.find((f) => f.key === key);
    if (!field) return [];
    const gated = owners.every((d) => d.labelIds.length > 0);
    return [
      {
        key,
        label: field.label,
        fieldType: field.fieldType,
        extractForAllDocuments: !gated,
        gateLabelIds: [...new Set(owners.flatMap((d) => d.labelIds))],
        gateLabelMatch: 'any',
        minLabelConfidence: null,
        confidenceGateEnabled: gated ? true : null,
        showInFilter: owners.some((d) => d.fields.some((f) => f.key === key && f.showInFilter)),
      },
    ];
  });
  return [...kept, ...added];
}
