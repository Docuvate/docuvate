// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Documents that belong together: a contract with its amendments, an order with its part and final
 * invoices. They share the value of the schema field with the role "reference". Pure functions. */
import { REFERENCE_FIELD_ROLE, isAmountFieldRole, isDateFieldRole } from '@docuvate/contracts';

import { needsLook } from './model.js';

const END = ['term_end', 'valid_until'];
const NOTICE = 'notice_deadline';
const EVENT = ['due', 'appointment', 'deadline'];

/** Same number, however it is spaced or capitalised. */
const plain = (text) => String(text).replace(/\s+/g, '').toLocaleUpperCase('de');
const byDate = (a, b) => (a.date || '').localeCompare(b.date || '') || a.id.localeCompare(b.id);

/** The first field of a document that fits and has a readable value. */
function valueOf(schema, doc, fits) {
  for (const sf of schema.fields.filter(fits)) {
    const f = doc.fields.find((x) => x.key === sf.key && x.value !== null && !x.bad);
    if (f) return { key: sf.key, value: f.value, unsure: needsLook(f) };
  }
  return null;
}

/**
 * When a document counts on the timeline: its due date or appointment, else, where money is asked
 * for, the date it was issued. The day it was uploaded says nothing about the month of a payment.
 */
export function eventDate(schema, doc) {
  const found =
    valueOf(schema, doc, (f) => EVENT.includes(f.role)) ??
    (schema.fields.some((f) => isAmountFieldRole(f.role))
      ? valueOf(schema, doc, (f) => f.type === 'date' && !f.role)
      : null);
  return { date: found?.value ?? doc.date, unsure: !!found?.unsure };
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

/**
 * Cases across kinds of documents: offer, measurement, acceptance, defects and invoices of one
 * order. Only the same field counts, so an order 118 and a contract 118 stay apart. A number that
 * appears in one kind of document only is already grouped there and left out here.
 */
export function projects(schemas, docs, now) {
  const groups = new Map();
  for (const schema of schemas) {
    for (const d of docs.filter((x) => x.schema === schema.id)) {
      const ref = valueOf(schema, d, (f) => f.role === REFERENCE_FIELD_ROLE);
      if (!ref) continue;
      const id = `${ref.key}:${plain(ref.value)}`;
      if (!groups.has(id)) groups.set(id, { id, ref: ref.value, steps: [] });
      const issued = valueOf(schema, d, (f) => f.type === 'date' && !f.role);
      const dates = schema.fields
        .filter((f) => isDateFieldRole(f.role))
        .map((f) => ({ d, name: f.name, ...valueOf(schema, d, (x) => x === f) }))
        .filter((x) => x.value);
      groups.get(id).steps.push({
        d,
        kind: schema.name,
        date: issued?.value ?? d.date,
        unsure: !!(ref.unsure || issued?.unsure),
        dates,
      });
    }
  }
  return [...groups.values()]
    .filter((g) => new Set(g.steps.map((x) => x.d.schema)).size > 1)
    .map(({ id, ref, steps }) => {
      steps.sort((a, b) => a.date.localeCompare(b.date) || a.d.id.localeCompare(b.d.id));
      const dates = steps.flatMap((x) => x.dates).sort((a, b) => a.value.localeCompare(b.value));
      const next = dates.find((x) => x.value >= now) ?? null;
      return {
        id,
        ref,
        steps,
        docs: steps.map((x) => x.d),
        title: `${ref} · ${steps[0].d.title}`,
        start: steps[0].date,
        stop: [steps.at(-1).date, dates.at(-1)?.value ?? ''].sort().at(-1),
        notice: next?.value ?? null,
        noticeName: next?.name ?? null,
        noticeDoc: next?.d ?? null,
        next: next?.value ?? null,
        unsure: steps.some((x) => x.unsure) || !!next?.unsure,
      };
    })
    .sort(
      (a, b) => (a.next ?? '9999').localeCompare(b.next ?? '9999') || b.stop.localeCompare(a.stop)
    );
}

/** Documents that ask for money; an offer names an amount, too, but nobody has to pay it yet. */
export const withPayment = (schemas, docs) =>
  docs.filter((d) =>
    schemas
      .find((s) => s.id === d.schema)
      ?.fields.some(
        (sf) =>
          isAmountFieldRole(sf.role) &&
          d.fields.some((f) => f.key === sf.key && typeof f.value === 'number' && !f.bad)
      )
  );
