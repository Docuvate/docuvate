// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial doubles of collaborators */
import { describe, expect, it, vi } from 'vitest';

import { ApplyGlobalRecognizedFieldsUseCase } from './apply-global-recognized-fields.use-case.js';
import { FieldAnswersService } from './field-answers.service.js';

type Deps = ConstructorParameters<typeof ApplyGlobalRecognizedFieldsUseCase>;
type AnswerDeps = ConstructorParameters<typeof FieldAnswersService>;

const def = (key: string) => ({
  id: `def-${key}`,
  key,
  label: key,
  fieldType: 'text',
  extractForAllDocuments: true,
  gateLabelIds: [],
  gateLabelMatch: 'all',
  minLabelConfidence: null,
  confidenceGateEnabled: false,
});

async function run(rankerValue: string, referenceType = 'text') {
  const fields = [
    { key: 'global:total', value: 'confirmed by a person', userConfirmed: true },
    { key: 'global:reference', value: 'old' },
  ];
  const feedback = {
    listCorrectedFieldKeysForDocument: () => Promise.resolve([]),
    listRecentForFieldKeys: () => Promise.resolve([]),
  };
  const updateForUser = vi.fn(() => Promise.resolve());
  const useCase = new ApplyGlobalRecognizedFieldsUseCase(
    {
      findByIdForUser: () =>
        Promise.resolve({
          id: 'doc',
          extraction: { text: 't', fields, blocks: [{ text: 't', page: 1 }] },
        }),
      updateForUser,
    } as unknown as Deps[0],
    {
      listForUser: () =>
        Promise.resolve([def('total'), { ...def('reference'), fieldType: referenceType }]),
    } as unknown as Deps[1],
    {
      listTagsForDocument: () => Promise.resolve([]),
      listSuggestions: () => Promise.resolve([]),
    } as unknown as Deps[2],
    {
      read: () => Promise.resolve({ minLabelConfidence: 0.5, confidenceGateEnabled: false }),
    } as unknown as Deps[3],
    feedback as unknown as Deps[4],
    { upsertMany: () => Promise.resolve() } as unknown as Deps[5],
    new FieldAnswersService(
      { extractLabelFields: () => Promise.resolve([]) } as unknown as AnswerDeps[0],
      feedback as unknown as AnswerDeps[1],
      {
        meanings: () => Promise.resolve(new Map()),
        confirmedValues: () => Promise.resolve([]),
      } as unknown as AnswerDeps[2]
    ),
    {
      rank: () =>
        Promise.resolve({
          revision: 0,
          results: ['total', 'reference'].map((key) => ({
            key,
            value: rankerValue,
            confidence: 0.9,
            abstained: rankerValue === '',
          })),
        }),
      suggest: () => Promise.resolve(),
      runCandidate: () => Promise.resolve(),
    } as unknown as Deps[7]
  );
  await useCase.execute('doc', 'user');
  return updateForUser.mock.calls as unknown as [
    string,
    string,
    { extractionFields: { key: string; value: string }[] },
  ][];
}

describe('ApplyGlobalRecognizedFieldsUseCase', () => {
  it.each(['recognized again', ''])(
    'never replaces or clears a confirmed value (ranker answers %j)',
    async (answer) => {
      const calls = await run(answer);
      expect(calls).toHaveLength(1);
      const written = calls[0]?.[2].extractionFields ?? [];
      expect(written).toContainEqual(
        expect.objectContaining({ key: 'global:total', value: 'confirmed by a person' })
      );
      expect(written.find((f) => f.key === 'global:reference')?.value).toBe(answer || undefined);
    }
  );

  it('does not store a value that cannot be the type of its field', async () => {
    const text = await run('Stromvertrag', 'date');
    expect(text[0]?.[2].extractionFields.some((f) => f.value === 'Stromvertrag')).toBe(false);
    const date = await run('31.12.2026', 'date');
    expect(date[0]?.[2].extractionFields).toContainEqual(
      expect.objectContaining({ key: 'global:reference', value: '31.12.2026' })
    );
  });
});
