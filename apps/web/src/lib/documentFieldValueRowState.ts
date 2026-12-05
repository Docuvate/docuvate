// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { dedupeExtractedFields, type ExtractedField, semanticFieldKey } from '@docuvate/contracts';

import type { FieldValueRowState } from '../components/ui/FieldValueRow';

/**
 * Only a person's confirm or correction marks a value as confirmed. Model confidence, however
 * high, keeps it a suggestion (UC12/13).
 */
export function isUserConfirmedField(field: Pick<ExtractedField, 'userConfirmed'>): boolean {
  return field.userConfirmed === true;
}

export function fieldValueRowState(
  field: ExtractedField,
  baseline: ExtractedField | undefined
): FieldValueRowState {
  if (baseline && field.value.trim() !== baseline.value.trim()) {
    return 'corrected';
  }
  if (isUserConfirmedField(field)) {
    return 'confirmed';
  }
  return 'suggested';
}

/**
 * Set `key` to a user-typed value (confirmed) and drop other shared-scope rows that share the
 * same semantic slot (e.g. `amount` vs `global:betrag`) so the workbench cannot show two Betrag.
 */
export function withSavedFieldValue(
  fields: readonly ExtractedField[],
  key: string,
  value: string
): ExtractedField[] {
  const nextValue: ExtractedField = { key, value, confidence: 1, userConfirmed: true };
  const withTarget = fields.some((field) => field.key === key)
    ? fields.map((field) => (field.key === key ? { ...field, ...nextValue } : field))
    : [...fields, nextValue];
  const semantic = semanticFieldKey({ key, value });
  const withoutSemanticSiblings = withTarget.filter((field) => {
    if (field.key === key) return true;
    // Label-scoped rows keep their own slots; shared global/plain aliases collapse.
    if (field.tagId || /^label:/i.test(field.key)) return true;
    return semanticFieldKey(field) !== semantic;
  });
  return dedupeExtractedFields(withoutSemanticSiblings);
}
