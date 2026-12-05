// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentDto, ExtractedField, FieldSuggestionRow } from '@docuvate/contracts';
import { suggestionRejectMatches } from '@docuvate/contracts';

/**
 * Structuring is the lasting working state of a document, not a stage it passes through.
 * Each aspect reports what is left to do, from evidence only:
 *
 * - `pending` / `processing` / `failed`: technical processing (worker status).
 * - `open`: concrete open items exist (count when known).
 * - `no_open_items`: processing ran and nothing is flagged, but no person confirmed it.
 * - `confirmed`: a person confirmed every item (only where the data records that).
 * - `unavailable`: this aspect does not exist for the document (e.g. no layout for a photo).
 * - `unknown`: the current payload does not carry the evidence (e.g. fields in list rows).
 *
 * Labels are not a Struktur aspect — they gate Extrahierte Felder via the catalog outside this strip.
 */
export const STRUCTURING_ASPECTS = ['text', 'image', 'table', 'layout', 'fields'] as const;
export type StructuringAspect = (typeof STRUCTURING_ASPECTS)[number];

export type AspectState =
  | 'pending'
  | 'processing'
  | 'failed'
  | 'open'
  | 'no_open_items'
  | 'confirmed'
  | 'unavailable'
  | 'unknown';

export interface AspectStatus {
  aspect: StructuringAspect;
  state: AspectState;
  /** Open items when countable; null when the state has no meaningful count. */
  open: number | null;
}

type AspectDocument = Pick<
  DocumentDto,
  'status' | 'tags' | 'tagSuggestions' | 'layoutIrAvailable' | 'extraction'
>;

interface FieldEvidence {
  fields: readonly Pick<ExtractedField, 'key' | 'value' | 'userConfirmed'>[];
  suggestions: readonly FieldSuggestionRow[];
  /** Durable rejects for field+value; excluded from open counts. */
  rejects?: readonly { fieldKey: string; valueNormalized: string }[];
}

function technicalState(status: DocumentDto['status']): AspectState | null {
  switch (status) {
    case 'uploaded':
    case 'queued':
      return 'pending';
    case 'extracting':
      return 'processing';
    case 'failed':
      return 'failed';
    case 'ready':
      return null;
  }
}

/** Layout-derived aspects come out of the same run: after a failed read they were never produced. */
function dependentState(status: DocumentDto['status']): AspectState | null {
  const technical = technicalState(status);
  return technical === 'failed' ? 'pending' : technical;
}

function textStatus(doc: AspectDocument): AspectStatus {
  const technical = technicalState(doc.status);
  if (technical) return { aspect: 'text', state: technical, open: null };
  if (!doc.extraction) return { aspect: 'text', state: 'unknown', open: null };
  // No OCR confirmation is recorded anywhere, so text is never reported as confirmed.
  return doc.extraction.text.trim() === ''
    ? { aspect: 'text', state: 'open', open: null }
    : { aspect: 'text', state: 'no_open_items', open: null };
}

function imageStatus(doc: AspectDocument): AspectStatus {
  const technical = dependentState(doc.status);
  if (technical) return { aspect: 'image', state: technical, open: null };
  // Hide Bild until image regions ship — an empty tab is worse than a missing one.
  void doc;
  return { aspect: 'image', state: 'unavailable', open: null };
}

function tableStatus(doc: AspectDocument): AspectStatus {
  const technical = dependentState(doc.status);
  if (technical) return { aspect: 'table', state: technical, open: null };
  const available = doc.extraction?.layoutIrAvailable ?? doc.layoutIrAvailable;
  if (available === true) return { aspect: 'table', state: 'no_open_items', open: null };
  if (available === false) return { aspect: 'table', state: 'unavailable', open: null };
  return { aspect: 'table', state: 'unknown', open: null };
}

function layoutStatus(doc: AspectDocument): AspectStatus {
  const technical = dependentState(doc.status);
  if (technical) return { aspect: 'layout', state: technical, open: null };
  const available = doc.extraction?.layoutIrAvailable ?? doc.layoutIrAvailable;
  if (available === true) return { aspect: 'layout', state: 'no_open_items', open: null };
  if (available === false) return { aspect: 'layout', state: 'unavailable', open: null };
  return { aspect: 'layout', state: 'unknown', open: null };
}

function fieldStatus(doc: AspectDocument, evidence: FieldEvidence | null): AspectStatus {
  const technical = dependentState(doc.status);
  if (technical) return { aspect: 'fields', state: technical, open: null };
  if (!evidence) return { aspect: 'fields', state: 'unknown', open: null };
  const rejects = evidence.rejects ?? [];
  const rejected = (fieldKey: string, value: string) =>
    rejects.some((item) =>
      suggestionRejectMatches(item.fieldKey, item.valueNormalized, fieldKey, value)
    );
  const values = evidence.fields;
  const filled = values.filter((field) => field.value.trim() !== '');
  const openValues = values.filter(
    (field) =>
      field.userConfirmed !== true &&
      (field.value.trim() === '' || !rejected(field.key, field.value))
  );
  const openSuggestions = evidence.suggestions.filter((s) => !rejected(s.key, s.value));
  const open = openValues.length + openSuggestions.length;
  if (open > 0) return { aspect: 'fields', state: 'open', open };
  if (filled.length === 0) return { aspect: 'fields', state: 'no_open_items', open: null };
  return { aspect: 'fields', state: 'confirmed', open: null };
}

/** Per-aspect state for the Struktur ribbon. Pass field evidence on the viewer. */
export function structuringAspects(
  doc: AspectDocument,
  evidence: FieldEvidence | null = null
): AspectStatus[] {
  return [
    textStatus(doc),
    imageStatus(doc),
    tableStatus(doc),
    layoutStatus(doc),
    fieldStatus(doc, evidence),
  ];
}

export function aspectNeedsWork(status: AspectStatus): boolean {
  return status.state === 'open' || status.state === 'failed';
}

/** Sum of countable open items (aspects without a count add one). */
export function openAspectItems(statuses: readonly AspectStatus[]): number {
  return statuses
    .filter((status) => status.state === 'open')
    .reduce((sum, status) => sum + (status.open ?? 1), 0);
}
