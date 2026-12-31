// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { SetupUnsortedItemDto } from '@docuvate/contracts';

import type { KindGuess } from './kinds.js';
import { KINDS } from './proposal.js';

export interface SortSchema {
  id: string;
  name: string;
  /** Id in the marketplace, for a schema that comes from there. */
  catalogId: string | null;
  /** Labels of the active version; none while there is only a draft. */
  labelIds: readonly string[];
}

/** A document a person has sorted. */
export interface SortExample {
  schemaId: string;
  place: readonly number[];
}

/**
 * Closeness to a sorted document. Measured on synthetic pages (three draws of twelve kinds the
 * projection had never seen, plus tax assessments and medical letters): from SURE on, at least 99 %
 * of the suggestions were right; with one sorted document per schema they covered half of the rest.
 */
const SURE = 0.5;
/** Below this, a guess of either source is not worth showing. */
const LEAST = 0.3;

const same = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();
const dot = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((sum, x, i) => sum + x * (b[i] ?? 0), 0);

type Suggestion = Omit<SetupUnsortedItemDto, 'documentId'>;
const NONE: Suggestion = { schemaId: null, kind: null, sure: false };

/** The schema a recognized kind leads to, a kind the tenant has no schema for, or nothing. */
function target(id: string, schemas: readonly SortSchema[]): Suggestion {
  const kind = KINDS[id];
  if (!kind) return NONE;
  // An own schema of the same name means the same documents.
  const known =
    schemas.find((s) => s.catalogId === id) ?? schemas.find((s) => same(s.name, kind.name));
  if (!known) return { ...NONE, kind: { id, name: kind.name } };
  return known.labelIds.length ? { ...NONE, schemaId: known.id } : NONE;
}

/**
 * What a document most likely is. What a person has sorted counts more than the general model, but
 * where the two contradict each other, nothing is sure. Neither is a kind that needs a new schema.
 */
export function suggest(
  place: readonly number[] | null,
  guess: KindGuess | null,
  examples: readonly SortExample[],
  schemas: readonly SortSchema[]
): Suggestion {
  let learned: { schemaId: string; score: number } | null = null;
  if (place)
    for (const { schemaId, place: other } of examples) {
      const score = dot(place, other);
      if (score >= LEAST && score > (learned?.score ?? 0)) learned = { schemaId, score };
    }
  const general = guess && guess.score >= LEAST ? target(guess.id, schemas) : NONE;
  const modelSure = general !== NONE && !!guess?.sure;
  if (learned && learned.score >= SURE)
    return {
      schemaId: learned.schemaId,
      kind: null,
      sure: !modelSure || general.schemaId === learned.schemaId,
    };
  if (modelSure) return { ...general, sure: general.schemaId !== null };
  if (learned && (general === NONE || learned.score >= (guess?.score ?? 0)))
    return { schemaId: learned.schemaId, kind: null, sure: false };
  // A mere guess is no reason to create a schema.
  return general.schemaId ? general : NONE;
}
