// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** Fusion weight of each document search leg. */
interface SearchLegWeights {
  /** Title equals the query (case-insensitive). */
  readonly exactTitle: number;
  /** Title, file name, text or a value contains the query as typed, e.g. an invoice number. */
  readonly literal: number;
  /** Title contains the query as a phrase. */
  readonly titlePhrase: number;
  /** Full-text match on the document search vector. */
  readonly fullText: number;
  /** Trigram similarity on title and filename. */
  readonly titleTrigram: number;
  /** Full-text match on text chunks. */
  readonly chunkFullText: number;
  /** Match on extracted field values. */
  readonly fieldValue: number;
  /** Embedding similarity. */
  readonly embedding: number;
}

/**
 * The exact-title leg outweighs all other legs together, so a document whose title is the query
 * ranks first even when another document is the top hit of every other leg. The literal leg does the
 * same one step below: it gives every document that contains the query the same amount, so a document
 * with "RE-2026-1041" comes before one that only shares "2026", and the other legs keep the order
 * within both groups. An exact title contains the query, so it always has both.
 */
export const SEARCH_LEG_WEIGHTS: SearchLegWeights = {
  exactTitle: 7,
  literal: 7,
  titlePhrase: 1,
  fullText: 1,
  titleTrigram: 1,
  chunkFullText: 1,
  fieldValue: 1,
  embedding: 1,
};
