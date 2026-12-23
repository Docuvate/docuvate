// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Documents that belong together: a contract with its amendments, an order with its part and final
 * invoices. They share the value of the schema field with the role "reference". Pure functions. */
import { REFERENCE_FIELD_ROLE } from '@docuvate/contracts';

import { needsLook } from './model.js';

const END = ['term_end', 'valid_until'];
const NOTICE = 'notice_deadline';

/** Same number, however it is spaced or capitalised. */
const plain = (text) => String(text).replace(/\s+/g, '').toLocaleUpperCase('de');
const byDate = (a, b) => (a.date || '').localeCompare(b.date || '') || a.id.localeCompare(b.id);

/** The first field of a document that fits and has a readable value. */
function valueOf(schema, doc, fits) {
  for (const sf of schema.fields.filter(fits)) {
    const f = doc.fields.find((x) => x.key === sf.key && x.value !== null && !x.bad);
    if (f) return { value: f.value, unsure: needsLook(f) };
  }
  return null;
}

/** Documents grouped by their reference, oldest first; without a reference each stands alone. */
export function cases(schema, docs) {
  const groups = new Map();
  for (const d of [...docs].sort(byDate)) {
    const ref = valueOf(schema, d, (f) => f.role === REFERENCE_FIELD_ROLE)?.value ?? null;
    const id = ref ? 'ref:' + plain(ref) : d.id;
    if (!groups.has(id)) groups.set(id, { id, ref, docs: [] });
    groups.get(id).docs.push(d);
  }
  return [...groups.values()];
}

/**
 * Terms of a kind of contract, one per case, those that need a decision next come first. The newest
 * document that names an end or a notice date decides: an amendment replaces the contract's.
 */
export function terms(schema, docs, now) {
  return cases(schema, docs)
    .map((c) => {
      const newest = (fits) => c.docs.map((d) => valueOf(schema, d, fits)).findLast(Boolean);
      const start = c.docs
        .map((d) => valueOf(schema, d, (f) => f.type === 'date' && !f.role))
        .find(Boolean);
      const stop = newest((f) => END.includes(f.role));
      const notice = newest((f) => f.role === NOTICE);
      const next = [notice?.value, stop?.value].filter((d) => d && d >= now).sort()[0] ?? null;
      return {
        ...c,
        title: c.docs[0].title,
        start: start?.value ?? c.docs[0].date,
        stop: stop?.value ?? null,
        notice: notice?.value ?? null,
        next,
        unsure: [start, stop, notice].some((v) => v?.unsure),
      };
    })
    .sort((a, b) => (a.next ?? '9999').localeCompare(b.next ?? '9999'));
}
