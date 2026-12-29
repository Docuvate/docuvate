// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* What is left to decide in a document: suggestions, unsure values and missing ones in one list. */
import { needsLook } from '../state/model.js';

const belongs = (f, s) => f.key === s.fieldKey || f.apiKey === 'global:' + s.fieldKey;
const decided = (f) => f.notPresent || ['confirmed', 'corrected'].includes(f.st);

/** Open rows `{ f, s }` in the order of the schema. A suggestion never questions a decided value;
 * one for a field outside the schema comes last, named by `labelOf`. */
export function openRows(fields, suggestions, labelOf) {
  const rows = fields
    .map((f) => ({ f, s: decided(f) ? undefined : suggestions.find((s) => belongs(f, s)) }))
    .filter(({ f, s }) => s || (!f.optional && needsLook(f)));
  const others = suggestions
    .filter((s) => !fields.some((f) => belongs(f, s)))
    .map((s) => ({ f: { key: s.fieldKey, label: labelOf(s.fieldKey), foreign: true }, s }));
  return [...rows, ...others];
}
