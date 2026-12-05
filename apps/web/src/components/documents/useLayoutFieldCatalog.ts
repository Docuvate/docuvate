// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractedField } from '@docuvate/contracts';
import { useMemo } from 'react';

interface LayoutFieldOption {
  value: string;
  label: string;
}

/** Field picker options + current values for the layout workspace side panel. */
export function useLayoutFieldCatalog(
  fields: ExtractedField[],
  knownFieldKeys: Set<string>,
  fieldLabelForKey: (key: string) => string
): { fieldOptions: LayoutFieldOption[]; existingFieldValues: Map<string, string> } {
  const fieldOptions = useMemo(() => {
    const keys = new Set<string>(knownFieldKeys);
    for (const field of fields) {
      if (field.key.startsWith('suggestion:')) {
        continue;
      }
      keys.add(field.key);
    }
    return [...keys]
      .map((key) => ({
        value: key,
        label: fieldLabelForKey(key),
      }))
      .sort((a, b) => a.label.localeCompare(b.label, 'de-DE'));
  }, [fieldLabelForKey, fields, knownFieldKeys]);

  const existingFieldValues = useMemo(() => {
    const values = new Map<string, string>();
    for (const field of fields) {
      if (field.key.startsWith('suggestion:')) {
        continue;
      }
      values.set(field.key, field.value);
    }
    return values;
  }, [fields]);

  return { fieldOptions, existingFieldValues };
}
