// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { isPlausibleExtractedDateValue } from './extracted-field-date.js';

export type ExtractedFieldRow = {
  key: string;
  value: string;
  confidence?: number;
  tagId?: string;
  userConfirmed?: boolean;
};

const LABEL_STORAGE_PREFIX = /^label:([0-9a-f-]{36}):(.+)$/i;
const GLOBAL_STORAGE_PREFIX = /^global:([a-z0-9_]+)$/i;

/** Maps catalog / heuristic keys to one semantic slot (e.g. date + datum). */
const SEMANTIC_ALIASES: Record<string, string> = {
  date: 'date',
  datum: 'date',
  documentdate: 'date',
  document_date: 'date',
  vendor: 'vendor',
  absender: 'vendor',
  supplier: 'vendor',
  lieferant: 'vendor',
  amount: 'amount',
  betrag: 'amount',
  total: 'amount',
  summe: 'amount',
  iban: 'iban',
  reference: 'reference',
  verwendungszweck: 'reference',
  invoicenumber: 'invoicenumber',
  rechnungsnummer: 'invoicenumber',
};

type FieldTier = 'label' | 'global' | 'plain';

function normalizeFieldKey(key: string): string {
  return key.trim().toLowerCase().replace(/[_-]+/g, '');
}

function baseFieldKey(field: ExtractedFieldRow): string {
  const global = GLOBAL_STORAGE_PREFIX.exec(field.key);
  if (global) {
    return global[1]!;
  }
  const label = LABEL_STORAGE_PREFIX.exec(field.key);
  if (label) {
    return label[2]!;
  }
  return field.key;
}

export function semanticFieldKey(field: ExtractedFieldRow): string {
  const normalized = normalizeFieldKey(baseFieldKey(field));
  return SEMANTIC_ALIASES[normalized] ?? normalized;
}

/** Omit date/datum semantic rows whose value is not a parseable calendar date. */
export function omitInvalidDateExtractedFields<T extends ExtractedFieldRow>(fields: T[]): T[] {
  return fields.filter((field) => {
    if (semanticFieldKey(field) !== 'date') {
      return true;
    }
    return isPlausibleExtractedDateValue(field.value);
  });
}

function fieldTier(field: ExtractedFieldRow): FieldTier {
  if (LABEL_STORAGE_PREFIX.test(field.key) || field.tagId) {
    return 'label';
  }
  if (GLOBAL_STORAGE_PREFIX.test(field.key)) {
    return 'global';
  }
  return 'plain';
}

const TIER_RANK: Record<FieldTier, number> = {
  label: 3,
  global: 2,
  plain: 1,
};

function pickPreferredField<T extends ExtractedFieldRow>(current: T, candidate: T): T {
  const currentRank = TIER_RANK[fieldTier(current)];
  const candidateRank = TIER_RANK[fieldTier(candidate)];
  if (candidateRank !== currentRank) {
    return candidateRank > currentRank ? candidate : current;
  }
  if (!candidate.userConfirmed !== !current.userConfirmed) {
    return candidate.userConfirmed ? candidate : current;
  }
  const currentConfidence = current.confidence ?? 0;
  const candidateConfidence = candidate.confidence ?? 0;
  if (candidateConfidence !== currentConfidence) {
    return candidateConfidence > currentConfidence ? candidate : current;
  }
  return current;
}

/**
 * Drops only rows that repeat another one. Every `global:<key>` belongs to a field definition of its
 * own, so two of them are never merged, however alike their names are (`lieferant`, `absender`).
 * Label rows stay per tag. A plain row, a heuristic reading, gives way to a global or label row of
 * the same meaning; a global row gives way to a label row of the same key. What a person confirmed
 * is never dropped in favour of another key.
 */
export function dedupeExtractedFields<T extends ExtractedFieldRow>(fields: T[]): T[] {
  const sanitized = omitInvalidDateExtractedFields(fields);
  if (sanitized.length <= 1) {
    return sanitized;
  }

  const covered = new Set<string>();
  const labelKeys = new Set<string>();
  for (const field of sanitized) {
    const tier = fieldTier(field);
    if (tier !== 'plain') {
      covered.add(semanticFieldKey(field));
    }
    if (tier === 'label') {
      labelKeys.add(normalizeFieldKey(baseFieldKey(field)));
    }
  }

  const slots = new Map<string, T>();
  for (const field of sanitized) {
    const tier = fieldTier(field);
    const semantic = semanticFieldKey(field);
    const key = normalizeFieldKey(baseFieldKey(field));
    const repeated =
      tier === 'plain' ? covered.has(semantic) : tier === 'global' && labelKeys.has(key);
    if (repeated && !field.userConfirmed) {
      continue;
    }
    const tagId = field.tagId ?? LABEL_STORAGE_PREFIX.exec(field.key)?.[1] ?? '';
    const slot =
      tier === 'label'
        ? `label:${tagId}:${semantic}`
        : tier === 'global'
          ? `global:${key}`
          : `plain:${semantic}`;
    const prev = slots.get(slot);
    slots.set(slot, prev ? pickPreferredField(prev, field) : field);
  }

  const merged = [...slots.values()];
  const unchanged =
    merged.length === sanitized.length && merged.every((row, i) => row === sanitized[i]);
  return unchanged ? sanitized : merged;
}
