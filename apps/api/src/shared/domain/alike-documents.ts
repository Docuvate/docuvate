// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** Confirmed documents per field among which the most alike ones are looked for. */
export const EXAMPLE_CANDIDATES_PER_FIELD = 40;
/** The start of a document names its sender and its kind; more text adds little and costs time. */
export const ALIKE_TEXT_CHARS = 6000;

const WORD = /[\p{L}][\p{L}\p{N}.&-]{2,}/gu;

const wordsOf = (text: string): Set<string> => new Set(text.toLowerCase().match(WORD) ?? []);

/**
 * Document ids, most alike first. Papers of one sender share words that hardly any other paper
 * has (name, street, footer), so a word counts more the fewer documents contain it. Documents
 * that are equally alike keep their order.
 */
export function mostAlikeFirst(
  target: string,
  candidates: readonly { id: string; text: string }[]
): string[] {
  const own = wordsOf(target);
  const others = candidates.map((c) => ({ id: c.id, words: wordsOf(c.text) }));
  const seen = new Map<string, number>();
  for (const { words } of others) {
    for (const word of words) seen.set(word, (seen.get(word) ?? 0) + 1);
  }
  const weight = (word: string) =>
    Math.log((others.length + 2) / ((seen.get(word) ?? 0) + 0.5)) ** 2;
  return others
    .map(({ id, words }) => {
      let shared = 0;
      let all = 0;
      for (const word of words) {
        const w = weight(word);
        all += w;
        if (own.has(word)) shared += w;
      }
      // Cosine without the target's own length, which is the same for every candidate.
      return { id, score: all > 0 ? shared / Math.sqrt(all) : 0 };
    })
    .sort((a, b) => b.score - a.score)
    .map(({ id }) => id);
}

/** At most `perField` rows of each field, from the documents that stand first in `order`. */
export function pickPerField<T>(
  rows: readonly T[],
  order: readonly string[],
  perField: number,
  of: { field: (row: T) => string; document: (row: T) => string }
): T[] {
  const rank = new Map(order.map((id, i) => [id, i]));
  const place = (row: T) => rank.get(of.document(row)) ?? order.length;
  const taken = new Map<string, number>();
  return [...rows]
    .sort((a, b) => place(a) - place(b))
    .filter((row) => {
      const count = taken.get(of.field(row)) ?? 0;
      taken.set(of.field(row), count + 1);
      return count < perField;
    });
}
