// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type ExtractedField,
  type ExtractionBlock,
  type FieldSuggestionRow,
  parseSuggestionStorageKey,
  semanticFieldKey,
  suggestionRejectMatches,
} from '@docuvate/contracts';

import { isUserConfirmedField, withSavedFieldValue } from './documentFieldValueRowState';

/** At or above this model confidence a value counts as "safe" for one-click bulk confirmation. */
const SAFE_CONFIDENCE = 0.9;

/**
 * `review`: extracted value, nobody looked yet.
 * `suggested`: heuristic value not yet a field.
 * `missing`: catalog/gated slot with no value yet (keep visible, never steal focus from filled review).
 */
export type WorkbenchRowState = 'review' | 'suggested' | 'missing' | 'confirmed';

/** Active reject of a concrete field+value on this document (durable). */
export interface SuggestionRejectRef {
  fieldKey: string;
  valueNormalized: string;
  correctionId?: string;
  value?: string;
}

export function releasedSuggestionRejects(
  rejects: readonly SuggestionRejectRef[],
  fieldKey: string,
  value: string
): { remaining: SuggestionRejectRef[]; correctionIds: string[] } {
  const remaining: SuggestionRejectRef[] = [];
  const correctionIds: string[] = [];
  for (const item of rejects) {
    if (!suggestionRejectMatches(item.fieldKey, item.valueNormalized, fieldKey, value)) {
      remaining.push(item);
      continue;
    }
    if (item.correctionId) {
      correctionIds.push(item.correctionId);
    }
  }
  return { remaining, correctionIds };
}

function isRejectedSuggestion(
  fieldKey: string,
  value: string,
  rejects: readonly SuggestionRejectRef[]
): boolean {
  if (rejects.length === 0) return false;
  return rejects.some((item) =>
    suggestionRejectMatches(item.fieldKey, item.valueNormalized, fieldKey, value)
  );
}

export interface WorkbenchRow {
  key: string;
  value: string;
  confidence: number | null;
  state: WorkbenchRowState;
}

/** Show search once the workbench lists more fields than fit in the gallery band. */
export const WORKBENCH_FILTER_MIN_FIELDS = 8;

export type WorkbenchScope = 'open' | 'all';

/** Filter workbench rows by open/all scope and optional label/value query. */
export function filterWorkbenchRows(
  rows: readonly WorkbenchRow[],
  scope: WorkbenchScope,
  query: string,
  fieldLabelForKey: (key: string) => string
): WorkbenchRow[] {
  const needle = query.trim().toLocaleLowerCase();
  return rows.filter((row) => {
    if (scope === 'open' && row.state === 'confirmed') return false;
    if (!needle) return true;
    const label = fieldLabelForKey(row.key).toLocaleLowerCase();
    return label.includes(needle) || row.value.toLocaleLowerCase().includes(needle);
  });
}

const STATE_ORDER: Record<WorkbenchRowState, number> = {
  review: 0,
  suggested: 1,
  missing: 2,
  confirmed: 3,
};

function fieldRowState(field: ExtractedField): WorkbenchRowState {
  if (isUserConfirmedField(field)) return 'confirmed';
  if (field.value.trim() === '') return 'missing';
  return 'review';
}

/**
 * One ordered work list for the viewer: open extractions first (least confident first), then
 * heuristic suggestions, then empty catalog slots, then confirmed values.
 */
export function workbenchRows(
  fields: readonly ExtractedField[],
  suggestions: readonly FieldSuggestionRow[],
  rejects: readonly SuggestionRejectRef[] = []
): WorkbenchRow[] {
  const rows: WorkbenchRow[] = fields
    .filter((field) =>
      field.value.trim() === ''
        ? true
        : isUserConfirmedField(field)
          ? true
          : !isRejectedSuggestion(field.key, field.value, rejects)
    )
    .map((field) => ({
      key: field.key,
      value: field.value,
      confidence: field.confidence ?? null,
      state: fieldRowState(field),
    }));
  for (const suggestion of suggestions) {
    if (rows.some((row) => row.key === suggestion.key)) continue;
    const suggestionSemantic = semanticFieldKey({ key: suggestion.key, value: suggestion.value });
    if (
      rows.some(
        (row) => semanticFieldKey({ key: row.key, value: row.value }) === suggestionSemantic
      )
    ) {
      continue;
    }
    if (isRejectedSuggestion(suggestion.key, suggestion.value, rejects)) continue;
    rows.push({
      key: suggestion.key,
      value: suggestion.value,
      confidence: suggestion.confidence ?? null,
      state: 'suggested',
    });
  }
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const byState = STATE_ORDER[a.row.state] - STATE_ORDER[b.row.state];
      if (byState !== 0) return byState;
      if (a.row.state === 'review' || a.row.state === 'suggested') {
        const byConfidence = (a.row.confidence ?? 0) - (b.row.confidence ?? 0);
        if (byConfidence !== 0) return byConfidence;
      }
      return a.index - b.index;
    })
    .map(({ row }) => row);
}

export function openWorkbenchRowCount(rows: readonly WorkbenchRow[]): number {
  return rows.filter((row) => row.state !== 'confirmed').length;
}

/** Extracted (not heuristic) values a person can confirm in one go. */
export function safeConfirmKeys(rows: readonly WorkbenchRow[]): string[] {
  return rows
    .filter((row) => row.state === 'review' && (row.confidence ?? 0) >= SAFE_CONFIDENCE)
    .map((row) => row.key);
}

export function confirmFieldKeys(
  fields: readonly ExtractedField[],
  keys: ReadonlySet<string>
): ExtractedField[] {
  let next = [...fields];
  for (const key of keys) {
    const field = next.find((row) => row.key === key);
    if (!field) continue;
    next = withSavedFieldValue(next, key, field.value);
  }
  return next;
}

/**
 * "The value is right, the field is wrong": moves the value to `toKey` (recorded as a
 * correction there) and drops it from `fromKey`.
 */
export function reassignFieldValue(
  fields: readonly ExtractedField[],
  fromKey: string,
  toKey: string
): ExtractedField[] {
  const source = fields.find((field) => field.key === fromKey);
  if (!source || fromKey === toKey) return [...fields];
  const rest = fields.filter((field) => field.key !== fromKey);
  return withSavedFieldValue(rest, toKey, source.value);
}

/** Turns a heuristic suggestion into a confirmed field (drops its `suggestion:` storage row). */
export function acceptSuggestedField(
  fields: readonly ExtractedField[],
  key: string,
  value: string
): ExtractedField[] {
  const kept = fields.filter((field) => {
    const suggestionSemantic = parseSuggestionStorageKey(field.key);
    return suggestionSemantic !== key && field.key !== key;
  });
  return withSavedFieldValue(kept, key, value);
}

function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

/** OCR blocks whose text contains the value, so the viewer can show where it came from. */
export function blocksContainingValue(
  blocks: readonly ExtractionBlock[],
  value: string
): ExtractionBlock[] {
  const needle = normalize(value);
  if (needle.length < 2) return [];
  return blocks.filter((block) => normalize(block.text).includes(needle));
}

/** Next document in the review queue after the current one (wraps to the first other item). */
export function nextReviewDocumentId(
  items: readonly { documentId: string }[],
  currentId: string
): string | null {
  const index = items.findIndex((item) => item.documentId === currentId);
  const ordered = index < 0 ? items : [...items.slice(index + 1), ...items.slice(0, index)];
  return ordered.find((item) => item.documentId !== currentId)?.documentId ?? null;
}
