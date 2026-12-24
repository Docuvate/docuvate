// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** The label of a set that fits a document best, and how likely it is. */
export interface LabelSetMatch {
  documentId: string;
  setId: string;
  label: string;
  probability: number;
}

/** From this probability on a document counts for a set. */
const SURE = 0.9;
/** From this probability on a label is suggested for a document once its set is there. */
export const LIKELY = 0.7;
/** A single document rarely says which set a workspace needs; three together nearly always do. */
const FEWEST_DOCUMENTS = 3;

interface LabelSetOffer {
  setId: string;
  matches: LabelSetMatch[];
}

/** Under this key a declined offer is remembered, next to other declined recommendations. */
export const offerKey = (setId: string): string => `set:${setId}`;

/** Sets worth offering, the one with the most documents first. */
export function offersFrom(
  matches: readonly LabelSetMatch[],
  dismissed: ReadonlySet<string>
): LabelSetOffer[] {
  const bySet = new Map<string, LabelSetMatch[]>();
  for (const match of matches) {
    if (match.probability < SURE || dismissed.has(offerKey(match.setId))) continue;
    bySet.set(match.setId, [...(bySet.get(match.setId) ?? []), match]);
  }
  return [...bySet]
    .map(([setId, found]) => ({ setId, matches: found }))
    .filter((offer) => offer.matches.length >= FEWEST_DOCUMENTS)
    .sort((a, b) => b.matches.length - a.matches.length || a.setId.localeCompare(b.setId));
}
