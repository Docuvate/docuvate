// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import packed from './kinds.model.json';

const floats = (base64: string): Float32Array => {
  const bytes = Buffer.from(base64, 'base64');
  return Float32Array.from({ length: bytes.length / 4 }, (_, i) => bytes.readFloatLE(i * 4));
};
const rows = (flat: Float32Array, width: number): Float32Array[] =>
  Array.from({ length: flat.length / width }, (_, i) => flat.subarray(i * width, (i + 1) * width));

/**
 * A linear model over the stored document vectors. It belongs to one encoder revision, which a test
 * checks. Trained on synthetic pages only; sources are in THIRD_PARTY_NOTICES.md.
 */
const centre = floats(packed.centre);
const projection = rows(floats(packed.projection), centre.length);
const kinds = rows(floats(packed.kinds), projection.length);

const dot = (a: ArrayLike<number>, b: ArrayLike<number>): number => {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += (a[i] ?? 0) * (b[i] ?? 0);
  return sum;
};
const unit = (v: number[]): number[] => {
  const length = Math.sqrt(dot(v, v));
  return length > 0 ? v.map((x) => x / length) : v;
};

/** The vector around the centre of all kinds, and what the projection makes of it. */
function views(vector: readonly number[]): [own: number[], projected: number[]] | null {
  if (vector.length !== centre.length) return null;
  const own = unit([...vector]).map((x, i) => x - (centre[i] ?? 0));
  return [own, unit(projection.map((axis) => dot(axis, own)))];
}

export interface KindGuess {
  /** Id of the schema in the marketplace. */
  id: string;
  score: number;
  sure: boolean;
}

/** The kind a document vector is closest to, or null when that is none of the known ones. */
export function guessKind(vector: readonly number[]): KindGuess | null {
  const projected = views(vector)?.[1];
  if (!projected) return null;
  const scores = kinds.map((kind) => dot(kind, projected));
  const score = Math.max(...scores);
  const id = packed.ids[scores.indexOf(score)];
  return id ? { id, score, sure: score >= packed.least } : null;
}

/** The schema a document vector clearly belongs to, or null when the model is not sure. */
export function recognize(vector: readonly number[]): string | null {
  const guess = guessKind(vector);
  return guess?.sure ? guess.id : null;
}

/**
 * Where a document stands among others: a unit vector whose dot product with another one says how
 * much alike the two are. Half of it is the plain vector, so it also works for kinds the model does
 * not know.
 */
export function place(vector: readonly number[]): number[] | null {
  const both = views(vector);
  return both && unit([...unit(both[0]), ...both[1]]);
}
