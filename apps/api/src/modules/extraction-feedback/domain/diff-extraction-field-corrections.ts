// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractedField } from '@docuvate/contracts';

import { pairFields } from './correction-diff-slots.js';
import { extractionFieldValuesEquivalent } from './extraction-field-value-equivalence.js';

interface ExtractionFieldCorrectionDraft {
  fieldKey: string;
  oldValue: string;
  newValue: string;
  fieldTagId: string | null;
}

function normalizeValue(value: string | undefined): string {
  return (value ?? '').trim();
}

/** Emits one draft per field whose normalized value changed. */
export function diffExtractionFieldCorrections(
  before: ExtractedField[],
  after: ExtractedField[]
): ExtractionFieldCorrectionDraft[] {
  const drafts: ExtractionFieldCorrectionDraft[] = [];

  for (const { prev, next } of pairFields(before, after)) {
    const fieldKey = next?.key ?? prev?.key ?? '';
    const oldValue = normalizeValue(prev?.value);
    const newValue = normalizeValue(next?.value);
    if (extractionFieldValuesEquivalent(fieldKey, oldValue, newValue)) {
      continue;
    }
    drafts.push({
      fieldKey,
      oldValue,
      newValue,
      fieldTagId: next?.tagId ?? prev?.tagId ?? null,
    });
  }

  return drafts;
}
