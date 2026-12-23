// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import {
  conflictingKeys,
  normalizeSchemaDefinition,
  planRecognizedFields,
} from './extraction-schema.js';

const base = {
  fieldType: 'text' as const,
  required: false,
  description: '',
  positiveExamples: [],
  negativeExamples: [],
  showInFilter: false,
};

describe('extraction schema domain', () => {
  it('derives keys from labels and rejects duplicates', () => {
    const out = normalizeSchemaDefinition({
      fields: [{ ...base, key: '', label: 'Fälligkeit Straße', positiveExamples: [' a ', 'a'] }],
      labelIds: ['x', 'x', ' '],
    });
    expect(out.fields[0]?.key).toBe('falligkeit_strasse');
    expect(out.fields[0]?.positiveExamples).toEqual(['a']);
    expect(out.labelIds).toEqual(['x']);
    expect(() =>
      normalizeSchemaDefinition({
        fields: [
          { ...base, key: 'a', label: 'A' },
          { ...base, key: 'A', label: 'B' },
        ],
        labelIds: [],
      })
    ).toThrow();
  });

  it('replaces only the schema fields and gates them by its labels', () => {
    const current = [
      {
        key: 'own',
        label: 'Own',
        fieldType: 'text' as const,
        sortOrder: 0,
        extractForAllDocuments: true,
        gateLabelIds: [],
        gateLabelMatch: 'all' as const,
        minLabelConfidence: null,
        confidenceGateEnabled: null,
        showInFilter: true,
      },
      {
        key: 'old',
        label: 'Old',
        fieldType: 'text' as const,
        sortOrder: 1,
        extractForAllDocuments: true,
        gateLabelIds: [],
        gateLabelMatch: 'all' as const,
        minLabelConfidence: null,
        confidenceGateEnabled: null,
        showInFilter: false,
      },
    ];
    const previous = { fields: [{ ...base, key: 'old', label: 'Old' }], labelIds: [] };
    const next = { fields: [{ ...base, key: 'new', label: 'New' }], labelIds: ['t1'] };
    const plan = planRecognizedFields(current, previous, next);
    expect(plan.map((f) => f.key)).toEqual(['own', 'new']);
    expect(plan[1]).toMatchObject({
      extractForAllDocuments: false,
      gateLabelIds: ['t1'],
      gateLabelMatch: 'any',
      confidenceGateEnabled: true,
    });
    expect(planRecognizedFields(current, previous, null).map((f) => f.key)).toEqual(['own']);
  });

  it('shares a key between active schemas and follows the labels of all of them', () => {
    const contract = {
      fields: [{ ...base, key: 'beginn', label: 'Beginn' }],
      labelIds: ['vertrag'],
    };
    const policy = { fields: [{ ...base, key: 'beginn', label: 'Start' }], labelIds: ['police'] };
    expect(conflictingKeys(policy, [contract])).toEqual([]);
    expect(
      conflictingKeys({ ...policy, fields: [{ ...policy.fields[0], fieldType: 'date' }] }, [
        contract,
      ])
    ).toEqual(['beginn']);
    const plan = planRecognizedFields([], null, policy, [contract]);
    expect(plan).toHaveLength(1);
    expect(plan[0].gateLabelIds.sort()).toEqual(['police', 'vertrag']);
    // Switching one schema off keeps the field for the other one.
    const current = plan.map((f, sortOrder) => ({ ...f, sortOrder }));
    const after = planRecognizedFields(current, policy, null, [contract]);
    expect(after).toMatchObject([{ key: 'beginn', label: 'Beginn', gateLabelIds: ['vertrag'] }]);
  });
});
