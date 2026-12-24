// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial doubles of collaborators */
import { describe, expect, it, vi } from 'vitest';

import { ApplyGlobalRecognizedFieldsUseCase } from './apply-global-recognized-fields.use-case.js';
import { FieldAnswersService } from './field-answers.service.js';

type Deps = ConstructorParameters<typeof ApplyGlobalRecognizedFieldsUseCase>;
type AnswerDeps = ConstructorParameters<typeof FieldAnswersService>;

const def = (key: string): Record<string, unknown> => ({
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

async function run(rankerValue: string, eInvoiceNumber?: string) {
  const rankedKeys: string[][] = [];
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
          eInvoiceAvailable: eInvoiceNumber !== undefined,
          extraction: { text: 't', fields, blocks: [{ text: 't', page: 1 }] },
        }),
      findEInvoiceForUser: () =>
        Promise.resolve({ number: eInvoiceNumber, totals: { gross: null } }),
      updateForUser,
    } as unknown as Deps[0],
    {
      listForUser: () =>
        Promise.resolve(
          eInvoiceNumber === undefined
            ? [def('total'), def('reference')]
            : [def('total'), def('reference'), def('rechnungsnummer')]
        ),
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
      rank: (request: { fields: { key: string }[] }) => {
        rankedKeys.push(request.fields.map((f) => f.key));
        return Promise.resolve({
          revision: 0,
          results: ['total', 'reference'].map((key) => ({
            key,
            value: rankerValue,
            confidence: 0.9,
            abstained: rankerValue === '',
          })),
        });
      },
      suggest: () => Promise.resolve(),
      runCandidate: () => Promise.resolve(),
    } as unknown as Deps[7]
  );
  await useCase.execute('doc', 'user');
  const calls = updateForUser.mock.calls as unknown as [
    string,
    string,
    { extractionFields: { key: string; value: string; confidence?: number }[] },
  ][];
  return { calls, rankedKeys };
}

describe('ApplyGlobalRecognizedFieldsUseCase', () => {
  it.each(['recognized again', ''])(
    'never replaces or clears a confirmed value (ranker answers %j)',
    async (answer) => {
      const { calls } = await run(answer);
      expect(calls).toHaveLength(1);
      const written = calls[0]?.[2].extractionFields ?? [];
      expect(written).toContainEqual(
        expect.objectContaining({ key: 'global:total', value: 'confirmed by a person' })
      );
      expect(written.find((f) => f.key === 'global:reference')?.value).toBe(answer || undefined);
    }
  );

  it('takes from an e-invoice what it states and recognizes only the rest', async () => {
    const { calls, rankedKeys } = await run('recognized', 'RE-2026-0815');
    expect(rankedKeys).toEqual([['total', 'reference']]);
    const written = calls[0]?.[2].extractionFields ?? [];
    expect(written).toContainEqual({
      key: 'global:rechnungsnummer',
      value: 'RE-2026-0815',
      confidence: 1,
    });
    expect(written.find((f) => f.key === 'global:reference')?.value).toBe('recognized');
    expect(written.find((f) => f.key === 'global:total')?.value).toBe('confirmed by a person');
  });
});
