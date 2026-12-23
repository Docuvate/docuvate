// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* All schemas on one time axis. Schemas have nothing in common but time, so time is the axis: a
 * document is either an event (a box in its month) or a period (a bar from its start to its end).
 * Documents with the same contract or order number count as one case. A lane never grows with the
 * archive: it shows what comes next, and counts the rest per month. */
import { Fragment, useEffect, useState } from 'react';

import { Btn, IconBtn } from '../components/kit.js';
import { BASE, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { addMonths, daysBetween, plural, showDate, showMoney, today } from '../lib/values.js';
import { useApp } from '../state/context.js';
import { cases, projects, terms, withPayment } from '../state/cases.js';
import { activeSchemas, amountOf, isRead, needsLook, sums } from '../state/model.js';

const TERM = ['term_end', 'valid_until', 'notice_deadline'];
const EVENT = ['due', 'appointment', 'deadline'];
const LANES = 5;
const ROWS = 4;

export const moneyText = (sum) =>
  Object.entries(sum)
    .map(([cur, v]) => showMoney(v, cur || null))
    .join(' + ');
/** Rounded for the narrow cell; the exact sum is in the title. */
const roundText = (sum) =>
  Object.entries(sum).map(([cur, v]) =>
    v.toLocaleString('de-DE', {
      ...(cur ? { style: 'currency', currency: cur } : {}),
      maximumFractionDigits: 0,
    })
  );
const monthsFor = (width) => (width <= 360 ? 2 : width <= 600 ? 3 : width < 1280 ? 6 : 12);

export function Timeline() {
  const { S } = useApp();
  const now = today();
  const [N, setN] = useState(() => monthsFor(innerWidth));
  const [offset, setOffset] = useState(0);
  const [cell, setCell] = useState(null);
  const [all, setAll] = useState(false);
  const [more, setMore] = useState([]);
  useEffect(() => {
    const on = () => setN(monthsFor(innerWidth));
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const from = addMonths(addMonths(now, N === 12 ? -3 : N < 4 ? 0 : -1), offset);
  const end = addMonths(from, N);
  const days = daysBetween(from, end);
  const X = (iso) => (daysBetween(from, iso) / days) * 100;
  const clamp = (x) => Math.max(0, Math.min(100, x));
  const months = Array.from({ length: N }, (_, i) => addMonths(from, i));
  const move = (d) => {
    setCell(null);
    setOffset(d ? offset + d : 0);
  };
  const lanes = activeSchemas(S)
    .map((s) => ({ s, docs: S.docs.filter((d) => d.schema === s.id && isRead(d) && !d.dupOf) }))
    .filter((l) => l.docs.length)
    .sort((a, b) => b.docs.length - a.docs.length);
  if (!lanes.length)
    return html`<${Fragment}><h2>Ihre Daten im Zeitverlauf</h2><p class="soft">Sobald ein Dokument mit Schema gelesen ist, sehen Sie hier Zahlungen, Laufzeiten und Fristen auf einer Zeitachse.</p></${Fragment}>`;
  const without = S.docs.filter((d) => isRead(d) && !d.schema).length;

  const monthName = (m) => showDate(m, { month: 'long', year: 'numeric' });
  /** The list under a lane: one line per document, documents of one case together. */
  const list = (groupsOf, title, items, sub) => {
    const byId = new Map(items.map((x) => [x.d.id, x]));
    const line = (d, inside) => {
      const x = byId.get(d.id);
      const a = amountOf(S, d);
      return html`<a key=${d.id} class=${inside ? 'in' : ''} href=${BASE + 'doc/' + d.id}
        ><time class="num">${showDate(x.date, { day: '2-digit', month: '2-digit', ...(sub ? { year: '2-digit' } : {}) })}</time
        ><span
          >${d.title}${x.what ? html` <small class="soft">${x.what}</small>` : ''}${x.unsure ? html` <small class="stt warn">noch unsicher</small>` : ''}</span
        ><b class="num">${a ? showMoney(a.v, a.cur) : ''}</b></a
      >`;
    };
    const byDay = (a, b) => byId.get(a.id).date.localeCompare(byId.get(b.id).date);
    const groups = groupsOf(items.map((x) => x.d)).map((c) => ({
      ...c,
      docs: c.docs.sort(byDay),
    }));
    groups.sort((a, b) => byDay(a.docs[0], b.docs[0]));
    return html`<div class="tl-d">
      <b>${title}</b>
      <div class="tl-s">
        ${groups.map((c) =>
          c.docs.length > 1
            ? html`<${Fragment} key=${c.id}><p class="tl-v"><span>${c.caption ?? c.ref} · ${c.docs.length} Dokumente</span><b class="num">${c.caption && withPayment(S.schemas, c.docs).length ? 'Rechnungen ' : ''}${moneyText(sums(S, withPayment(S.schemas, c.docs)))}</b></p>${c.docs.map((d) => line(d, true))}</${Fragment}>`
            : line(c.docs[0], false)
        )}
      </div>
      <${IconBtn} n="x" s=${16} label="Schließen" onClick=${() => setCell(null)} />
    </div>`;
  };

  /** A lane of bars: the next few cases in full, the others counted per month. */
  const bars = ({ id, name, head, items, until, groupsOf, stepsOf }) => {
    const big = more.includes(id);
    const shown = big ? items : items.slice(0, ROWS);
    const rest = items.slice(shown.length);
    const restCells = months.map((m) => {
      const due = [];
      for (const x of rest) {
        const [date, what] =
          x.notice && x.notice >= now
            ? [x.notice, x.noticeName ?? 'kündbar bis']
            : [x.steps ? null : x.stop, 'endet'];
        if (date?.slice(0, 7) === m.slice(0, 7))
          due.push({ d: x.noticeDoc ?? x.docs[0], date, what, unsure: x.unsure });
      }
      return { m, due };
    });
    const openCase = cell?.s === id ? items.find((x) => x.id === cell.id) : null;
    const openMonth = cell?.s === id ? restCells.find((c) => c.m === cell.m && c.due.length) : null;
    const toggle = (key) =>
      setCell(
        cell?.s === id && Object.keys(key).every((k) => cell[k] === key[k])
          ? null
          : { s: id, ...key }
      );
    return html`<${Fragment} key=${id}><div class="tl-r">
        ${head}
        <div class="tl-b"><div class=${big ? 'tl-all' : ''}>
          ${shown.map((x) => {
            const left = clamp(X(x.start));
            const right = x.stop ? clamp(X(x.stop)) : 100;
            const endsText = until(x);
            const text = [
              x.title,
              x.docs.length > 1 && `${x.docs.length} Dokumente zu ${x.ref}`,
              endsText,
              x.notice && `${x.noticeName ?? 'kündbar bis'} ${showDate(x.notice)}`,
              x.unsure && 'noch unsicher',
            ].filter(Boolean);
            const cls =
              'tl-bar' +
              (right - left < 6 ? ' slim' : '') +
              (x.start < from ? ' in' : '') +
              (!x.stop || x.stop > end ? ' on' : '') +
              (x.unsure ? ' maybe' : '');
            // The title starts after a diamond that sits on the beginning of the bar.
            const mark = x.notice >= now ? X(x.notice) - left : -100;
            // What is due stands beside the diamond, where the bar has room for its title before it.
            const beside =
              x.noticeName && mark >= (N < 4 ? 50 : 28) && X(x.notice) < (N < 4 ? 45 : 78);
            const room =
              beside || (x.steps && mark > (right - left) / 2)
                ? { paddingRight: `calc(${Math.max(0, right - left - mark)}% + 10px)` }
                : mark > -3 && mark < (N < 4 ? 50 : 28)
                  ? { paddingLeft: `calc(${Math.max(0, mark)}% + 14px)` }
                  : {};
            return html`<div class="tl-l" key=${x.id}>
              <button
                type="button"
                class=${cls}
                style=${{ left: left + '%', width: Math.max(1, right - left) + '%', ...room }}
                aria-label=${text.join(', ')}
                title=${text.join(' · ')}
                aria-expanded=${x.docs.length > 1 ? openCase === x : undefined}
                onClick=${() => (x.docs.length > 1 ? toggle({ id: x.id }) : nav('doc/' + x.docs[0].id))}
              >
                <span>${x.steps && N < 4 ? x.ref : x.title}</span>${x.docs.length > 1 ? html`<em>${x.docs.length}</em>` : null}${beside ? null : html`<small>${endsText}</small>`}</button
              >${x.notice && x.notice >= now && x.notice >= from && x.notice < end ? html`<i class="tl-k" style=${{ left: X(x.notice) + '%' }}></i>` : null}${beside ? html`<small class="tl-w" aria-hidden="true" style=${{ left: X(x.notice) + '%' }}>${endsText}</small>` : null}
            </div>`;
          })}
          ${shown.length ? null : html`<p class="tl-e">Nichts in diesem Zeitraum</p>`}</div>${
            restCells.some((c) => c.due.length)
              ? html`<div class="tl-c tl-rest">
                  ${restCells.map((c) => (c.due.length ? html`<button type="button" key=${c.m} class="tl-cell" aria-expanded=${openMonth === c} aria-label=${`${name}, ${monthName(c.m)}: ${plural(c.due.length, 'weitere Frist', 'weitere Fristen')}`} onClick=${() => toggle({ m: c.m })}><small><i class="tl-k k-k"></i>${c.due.length}</small></button>` : html`<span key=${c.m}></span>`))}
                </div>`
              : null
          }${items.length > ROWS ? html`<button type="button" class="lnk" onClick=${() => setMore(big ? more.filter((y) => y !== id) : [...more, id])}>${big ? 'Nur die nächsten zeigen' : `${items.length - ROWS} weitere, davon ${rest.filter((x) => x.next && x.next < end).length} mit Frist in diesem Zeitraum`}</button>` : null}
        </div>
      </div>
      ${
        openCase
          ? list(
              groupsOf,
              openCase.steps ? 'Vorgang ' + openCase.ref : openCase.title,
              stepsOf(openCase),
              true
            )
          : openMonth
            ? list(groupsOf, `Weitere Fristen im ${monthName(openMonth.m)}`, openMonth.due)
            : null
      }</${Fragment}>`;
  };

  const running = projects(
    lanes.map((l) => l.s),
    lanes.flatMap((l) => l.docs),
    now
  );
  const projectLane = () => {
    const byDoc = new Map(running.flatMap((x) => x.docs.map((d) => [d.id, x])));
    return bars({
      id: 'projects',
      name: 'Vorgänge',
      head: html`<div class="tl-n"><b>Vorgänge</b><small>${running.length} mit mehreren Dokumentarten</small></div>`,
      items: running.filter((x) => x.start < end && x.stop >= from),
      until: (x) =>
        x.notice ? `${x.noticeName} ${showDate(x.notice)}` : 'zuletzt ' + showDate(x.stop),
      groupsOf: (ds) => {
        const found = new Map();
        for (const d of ds) {
          const x = byDoc.get(d.id);
          found.set(x.id, {
            id: x.id,
            ref: x.ref,
            caption: x.docs[0].title,
            docs: [...(found.get(x.id)?.docs ?? []), d],
          });
        }
        return [...found.values()];
      },
      stepsOf: (x) =>
        x.steps.map((y) => ({ d: y.d, date: y.date, what: y.kind, unsure: y.unsure })),
    });
  };

  const lane = ({ s, docs }) => {
    const open = docs.filter((d) => d.fields.some(needsLook)).length;
    const valueOf = (d, test) => {
      const sf = s.fields.find(
        (f) => test(f) && d.fields.some((x) => x.key === f.key && x.value !== null && !x.bad)
      );
      const f = sf && d.fields.find((x) => x.key === sf.key);
      return f ? { date: f.value, name: f.label, unsure: needsLook(f) } : null;
    };
    const head = html`<a class="tl-n" href=${BASE + 'data/' + s.id}
      ><b>${s.name}</b
      ><small
        >${plural(docs.length, 'Dokument', 'Dokumente')}${open ? html` · <span class="stt warn">${open} offen</span>` : ''}</small
      ></a
    >`;
    const isRange =
      s.fields.some((f) => TERM.includes(f.role)) && !s.fields.some((f) => EVENT.includes(f.role));
    if (isRange) {
      const items = terms(s, docs, now).filter((x) => x.start < end && (!x.stop || x.stop >= from));
      return bars({
        id: s.id,
        name: s.name,
        head,
        items,
        until: (x) => (x.stop ? 'bis ' + showDate(x.stop) : 'Ende nicht bekannt'),
        groupsOf: (ds) => cases(s, ds),
        stepsOf: (x) => x.docs.map((d) => ({ d, date: d.date })),
      });
    }
    const cells = months.map((m) => {
      const items = docs
        .map((d) => {
          const v = valueOf(d, (f) => EVENT.includes(f.role));
          return { d, date: v?.date ?? d.date, unsure: !!v?.unsure };
        })
        .filter((x) => x.date.slice(0, 7) === m.slice(0, 7))
        .sort((a, b) => a.date.localeCompare(b.date));
      return {
        m,
        items,
        sum: sums(
          S,
          items.map((x) => x.d)
        ),
      };
    });
    const open0 = cell?.s === s.id ? cells.find((c) => c.m === cell.m && c.items.length) : null;
    return html`<${Fragment} key=${s.id}><div class="tl-r">${head}<div class="tl-b tl-c">${cells.map(
      (c) =>
        c.items.length
          ? html`<button
              type="button"
              key=${c.m}
              class="tl-cell"
              aria-expanded=${open0 === c}
              title=${moneyText(c.sum)}
              aria-label=${`${s.name}, ${monthName(c.m)}: ${[plural(c.items.length, 'Dokument', 'Dokumente'), moneyText(c.sum)].filter(Boolean).join(', ')}`}
              onClick=${() => (c.items.length === 1 ? nav('doc/' + c.items[0].d.id) : setCell(open0 === c ? null : { s: s.id, m: c.m }))}
            >
              <span class="tl-x"
                >${c.items.slice(0, 8).map((x) => html`<i key=${x.d.id} class=${(x.unsure ? 'maybe' : '') + (x.date < now ? ' past' : '')}></i>`)}${c.items.length > 8 ? html`<small>+${c.items.length - 8}</small>` : null}</span
              >${roundText(c.sum).map((t) => html`<small key=${t} class="num">${t}</small>`)}
            </button>`
          : html`<span key=${c.m}></span>`
    )}</div></div>
      ${open0 ? list((ds) => cases(s, ds), `${s.name} im ${monthName(open0.m)}`, open0.items) : null}</${Fragment}>`;
  };

  const quarter = Math.ceil(N / 4);
  return html`<div class="tline"><header class="tl-h"><h2>Ihre Daten im Zeitverlauf</h2><${IconBtn} n="chevron-left" label="Früher" onClick=${() => move(-quarter)} /><${Btn} onClick=${() => move(0)} disabled=${!offset}>Heute</${Btn}><${IconBtn} n="chevron-right" label="Später" onClick=${() => move(quarter)} /></header>
    <div class="tl-g" style=${{ '--m': N }}><div class="tl-r tl-m"><span class="tl-n"></span><div class="tl-b tl-c">${months.map((m, i) => html`<span key=${m} class=${m.slice(0, 7) === now.slice(0, 7) ? 'now' : ''}>${showDate(m, { month: 'short' })}${i === 0 || m.slice(5, 7) === '01' ? html`<small>${m.slice(0, 4)}</small>` : null}</span>`)}</div></div>
      ${running.length ? projectLane() : null}${(all ? lanes : lanes.slice(0, LANES)).map(lane)}${now >= from && now < end ? html`<div class="tl-t" aria-hidden="true"><i style=${{ left: X(now) + '%' }}></i></div>` : null}</div>
    <footer class="legend"><span><i class="k-ev"></i>Zahlung oder Termin</span><span><i class="k-bar"></i>Laufzeit</span><span><i class="tl-k k-k"></i>${running.length ? 'Nächste Frist' : 'Kündbar bis'}</span><span><i class="k-ev maybe"></i>noch unsicher</span><span class="grow"></span>${lanes.length > LANES ? html`<button type="button" class="lnk" onClick=${() => setAll(!all)}>${all ? 'Weniger Dokumentarten' : `${lanes.length - LANES} weitere Dokumentarten`}</button>` : null}${without > 0 ? html`<a href=${BASE + 'documents/none'}>${plural(without, 'Dokument', 'Dokumente')} ohne Schema</a>` : null}</footer></div>`;
}
