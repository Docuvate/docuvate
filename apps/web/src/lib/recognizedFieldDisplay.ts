// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  dedupeExtractedFields,
  type ExtractedField,
  type FieldSuggestionRow,
  partitionRecognizedAndHeuristicSuggestions,
} from '@docuvate/contracts';

export function splitRecognizedFieldsAndSuggestions(
  fields: ExtractedField[],
  catalogKeys: ReadonlySet<string>
): { recognizedFields: ExtractedField[]; heuristicSuggestions: FieldSuggestionRow[] } {
  const { recognized, suggestions } = partitionRecognizedAndHeuristicSuggestions(
    fields,
    catalogKeys
  );
  // Shared-scope amount/date/… aliases (e.g. `amount` + `global:betrag`) collapse to one row.
  return {
    recognizedFields: dedupeExtractedFields(recognized),
    heuristicSuggestions: suggestions,
  };
}
