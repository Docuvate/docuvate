// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* eslint-disable @typescript-eslint/consistent-type-assertions -- partial doubles of collaborators */
import type { ExtractedField } from '@docuvate/contracts';
import { describe, expect, it, vi } from 'vitest';

import { AcceptDocumentReviewUseCase } from './accept-document-review.use-case.js';

type Deps = ConstructorParameters<typeof AcceptDocumentReviewUseCase>;

/** Accepts the review of a document with these fields; returns the fields written, if any. */
async function accept(fields: ExtractedField[], confirmedByUser: boolean) {
  const update = vi.fn(() => Promise.resolve());
  const useCase = new AcceptDocumentReviewUseCase(
    {
      findByIdForUser: () =>
        Promise.resolve({ title: 'Scan', filename: 'scan.pdf', extraction: { text: 't', fields } }),
    } as unknown as Deps[0],
    { listActiveFieldSuggestionRejects: () => Promise.resolve([]) } as unknown as Deps[1],
    { listTagsForDocument: () => Promise.resolve([]) } as unknown as Deps[2],
    { query: () => Promise.resolve({ rows: [] }) } as unknown as Deps[3],
    { execute: () => Promise.resolve() } as unknown as Deps[4],
    { execute: () => Promise.resolve([]) } as unknown as Deps[5],
    {} as unknown as Deps[6],
    { execute: update } as unknown as Deps[7],
    { execute: () => Promise.resolve([{ key: 'lieferant' }]) } as unknown as Deps[8],
    { execute: () => Promise.resolve() } as unknown as Deps[9],
    { loadFineConfirmThresholdMap: () => Promise.resolve(new Map()) } as unknown as Deps[10],
    { listMutuallyExclusiveTagPairs: () => Promise.resolve([]) } as unknown as Deps[11]
  );
  await useCase.execute('doc', 'user', {} as unknown as Parameters<typeof useCase.execute>[2], {
    confirmedByUser,
  });
  const calls = update.mock.calls as unknown as [
    string,
    string,
    { extractionFields: ExtractedField[] },
  ][];
  return calls[0]?.[2].extractionFields;
}

const guess = { key: 'suggestion:vendor', value: 'Baumarkt Nord GmbH', confidence: 0.97 };
const known = { key: 'global:lieferant', value: 'Holzhandel Muster GmbH', confidence: 1 };

describe('AcceptDocumentReviewUseCase', () => {
  it('fills an empty field with a sure guess', async () => {
    expect(await accept([guess], false)).toEqual([
      { key: 'vendor', value: 'Baumarkt Nord GmbH', confidence: 0.97 },
    ]);
  });

  it('never lets a guess displace a value without a person', async () => {
    expect(await accept([known, guess], false)).toBeUndefined();
  });

  it('takes the suggestion when a person accepts it', async () => {
    expect(await accept([known, guess], true)).toEqual([
      { key: 'vendor', value: 'Baumarkt Nord GmbH', confidence: 0.97, userConfirmed: true },
    ]);
  });
});
