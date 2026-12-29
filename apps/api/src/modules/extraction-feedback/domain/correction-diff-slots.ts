// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { dedupeExtractedFields, type ExtractedField, semanticFieldKey } from '@docuvate/contracts';

interface FieldPair {
  prev?: ExtractedField;
  next?: ExtractedField;
}

const meaning = (field: ExtractedField) => `${field.tagId ?? ''}:${semanticFieldKey(field)}`;

/**
 * Each field before a change with the same field after it: by its key, and where the key changed
 * (`date` became `global:datum`) by its meaning, so an alias does not count as a new value.
 */
export function pairFields(before: ExtractedField[], after: ExtractedField[]): FieldPair[] {
  const left = dedupeExtractedFields(before);
  const take = (match: (f: ExtractedField) => boolean) => {
    const at = left.findIndex(match);
    return at < 0 ? undefined : left.splice(at, 1)[0];
  };
  const byKey = dedupeExtractedFields(after).map((next) => ({
    next,
    prev: take((f) => f.key === next.key && f.tagId === next.tagId),
  }));
  const pairs: FieldPair[] = byKey.map(({ next, prev }) => ({
    next,
    prev: prev ?? take((f) => meaning(f) === meaning(next)),
  }));
  return [...pairs, ...left.map((prev) => ({ prev }))];
}
