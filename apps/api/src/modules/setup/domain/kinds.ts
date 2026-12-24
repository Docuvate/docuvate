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

/** The schema a document vector clearly belongs to, or null when the model is not sure. */
export function recognize(vector: readonly number[]): string | null {
  if (vector.length !== centre.length) return null;
  const own = unit([...vector]).map((x, i) => x - (centre[i] ?? 0));
  const place = unit(projection.map((axis) => dot(axis, own)));
  const scores = kinds.map((kind) => dot(kind, place));
  const best = scores.indexOf(Math.max(...scores));
  return (scores[best] ?? -1) >= packed.least ? (packed.ids[best] ?? null) : null;
}
