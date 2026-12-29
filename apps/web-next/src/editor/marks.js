// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Marking fields by hand: which fields there are, what a marked place says and which field comes
 * next. The words in a box are found with the same rules the server uses to store the value. */
import { joinedTokenText, tokensInsideRect } from '@docuvate/contracts';

import { currencyOf, typed } from '../lib/values.js';

/** Words of the page inside a box {x, y, w, h}. */
export const wordsIn = (words, b) =>
  tokensInsideRect(words, { x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h });
export const textIn = (words, box) => joinedTokenText(wordsIn(words, box));

const isUnit = (t) => !!currencyOf(t.text) && !/\d/.test(t.text);
/** `b` follows `a` in the same line, no more than a space away. */
const follows = (a, b) =>
  Math.abs(a.y0 - b.y0) < (a.y1 - a.y0) / 2 && b.x0 > a.x0 && b.x0 - a.x1 < (a.y1 - a.y0) * 0.75;

/** Box of the word at a point, an amount together with its currency; null between words. */
export function wordAt(words, x, y) {
  const i = words.findIndex((t) => x >= t.x0 && x <= t.x1 && y >= t.y0 && y <= t.y1);
  if (i < 0) return null;
  let [a, b] = [words[i], words[i]];
  const [prev, next] = [words[i - 1], words[i + 1]];
  if (isUnit(a) && prev && /\d$/.test(prev.text) && follows(prev, a)) a = prev;
  else if (/\d$/.test(b.text) && next && isUnit(next) && follows(b, next)) b = next;
  const [y0, y1] = [Math.min(a.y0, b.y0), Math.max(a.y1, b.y1)];
  return { x: a.x0, y: y0, w: b.x1 - a.x0, h: y1 - y0 };
}

/** Every field of the schema in its order, also optional ones the document has no value for. */
export function allFields(doc, schema) {
  const known = new Map(doc.fields.map((f) => [f.key, f]));
  return (schema?.fields ?? []).map(
    (sf) =>
      known.get(sf.key) ?? {
        key: sf.key,
        label: sf.name,
        type: sf.type,
        value: null,
        raw: null,
        conf: 0,
        st: 'missing',
        optional: true,
        apiKey: 'global:' + sf.key,
      }
  );
}

const isEmpty = (f) => f.value == null && !f.notPresent;

/** The next field without a value after `key`, starting over at the end; `done` were asked before. */
export function nextEmpty(fields, key, done = []) {
  const from = fields.findIndex((f) => f.key === key) + 1;
  const next = [...fields.slice(from), ...fields.slice(0, from)].find(
    (f) => f.key !== key && isEmpty(f) && !done.includes(f.key)
  );
  return next?.key ?? null;
}

const NOT = {
  date: 'Das ist kein Datum.',
  decimal: 'Das ist keine Zahl.',
  currency: 'Das ist kein Betrag.',
};
/** Why a marked text cannot be the value of a field; null when it can. */
export function misfit(field, text) {
  if (!text.trim()) return 'Hier wurde kein Text erkannt.';
  return typed(field.type, text) === null ? NOT[field.type] : null;
}

/** Fields for a marked text, the likely ones first: without a value, then of a type that fits. */
export function rankFields(fields, text) {
  const byType = (f) => {
    if (!text) return 1;
    if (misfit(f, text)) return 2;
    const amount = currencyOf(text) || /[.,]\d{2}$/.test(text);
    return f.type === 'date' || (f.type === 'currency' && amount) ? 0 : 1;
  };
  const rank = (f) => (isEmpty(f) ? 0 : 10) + byType(f);
  return [...fields].sort((a, b) => rank(a) - rank(b));
}
