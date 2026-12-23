// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* All schemas on one time axis. Schemas have nothing in common but time, so time is the axis: a
 * document is either an event (a box in its month) or a period (a bar from its start to its end). */
import { Fragment, useEffect, useState } from 'react';

import { Btn, IconBtn } from '../components/kit.js';
import { BASE, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { addMonths, daysBetween, plural, showDate, showMoney, today } from '../lib/values.js';
import { useApp } from '../state/context.js';
import { activeSchemas, amountOf, isRead, needsLook, sums } from '../state/model.js';

const END = ['term_end', 'valid_until'];
const NOTICE = 'notice_deadline';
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
      s.fields.some((f) => END.includes(f.role) || f.role === NOTICE) &&
      !s.fields.some((f) => EVENT.includes(f.role));
    if (isRange) {
      const items = docs
        .map((d) => {
          const start = valueOf(d, (f) => f.type === 'date' && !f.role);
          const stop = valueOf(d, (f) => END.includes(f.role));
          const notice = valueOf(d, (f) => f.role === NOTICE);
          return {
            d,
            start: start?.date ?? d.date,
            stop: stop?.date ?? null,
            notice: notice?.date ?? null,
            unsure: [start, stop, notice].some((v) => v?.unsure),
          };
        })
        .filter((x) => x.start < end && (!x.stop || x.stop >= from))
        .sort((a, b) => (a.notice ?? a.stop ?? '9').localeCompare(b.notice ?? b.stop ?? '9'));
      const big = more.includes(s.id);
      const shown = big ? items : items.slice(0, ROWS);
      return html`<div class="tl-r" key=${s.id}>
        ${head}
        <div class="tl-b">
          ${shown.map((x) => {
            const left = clamp(X(x.start));
            const right = x.stop ? clamp(X(x.stop)) : 100;
            const until = x.stop ? 'bis ' + showDate(x.stop) : 'Ende nicht bekannt';
            const text = [
              x.d.title,
              until,
              x.notice && 'kündbar bis ' + showDate(x.notice),
              x.unsure && 'noch unsicher',
            ].filter(Boolean);
            const cls =
              'tl-bar' +
              (x.start < from ? ' in' : '') +
              (!x.stop || x.stop > end ? ' on' : '') +
              (x.unsure ? ' maybe' : '');
            // The title starts after a diamond that sits on the beginning of the bar.
            const mark = x.notice ? X(x.notice) - left : -100;
            const room =
              mark > -3 && mark < 12 ? { paddingLeft: `calc(${Math.max(0, mark)}% + 14px)` } : {};
            return html`<div class="tl-l" key=${x.d.id}>
              <button
                type="button"
                class=${cls}
                style=${{ left: left + '%', width: Math.max(1, right - left) + '%', ...room }}
                aria-label=${text.join(', ')}
                title=${text.join(' · ')}
                onClick=${() => nav('doc/' + x.d.id)}
              >
                <span>${x.d.title}</span><small>${until}</small></button
              >${x.notice && x.notice >= from && x.notice < end ? html`<i class="tl-k" style=${{ left: X(x.notice) + '%' }}></i>` : null}
            </div>`;
          })}
          ${shown.length ? null : html`<p class="tl-e">Nichts in diesem Zeitraum</p>`}${items.length > ROWS ? html`<button type="button" class="lnk" onClick=${() => setMore(big ? more.filter((y) => y !== s.id) : [...more, s.id])}>${big ? 'Weniger zeigen' : `${items.length - ROWS} weitere`}</button>` : null}
        </div>
      </div>`;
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
    const monthName = (m) => showDate(m, { month: 'long', year: 'numeric' });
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
      ${
        open0
          ? html`<div class="tl-d">
              <b>${s.name} im ${monthName(open0.m)}</b>${open0.items.map((x) => {
                const a = amountOf(S, x.d);
                return html`<a key=${x.d.id} href=${BASE + 'doc/' + x.d.id}
                  ><time class="num">${showDate(x.date, { day: '2-digit', month: '2-digit' })}</time
                  ><span
                    >${x.d.title}${x.unsure ? html` <small class="stt warn">noch unsicher</small>` : ''}</span
                  ><b class="num">${a ? showMoney(a.v, a.cur) : ''}</b></a
                >`;
              })}<${IconBtn} n="x" s=${16} label="Schließen" onClick=${() => setCell(null)} />
            </div>`
          : null
      }</${Fragment}>`;
  };

  const quarter = Math.ceil(N / 4);
  return html`<div class="tline"><header class="tl-h"><h2>Ihre Daten im Zeitverlauf</h2><${IconBtn} n="chevron-left" label="Früher" onClick=${() => move(-quarter)} /><${Btn} onClick=${() => move(0)} disabled=${!offset}>Heute</${Btn}><${IconBtn} n="chevron-right" label="Später" onClick=${() => move(quarter)} /></header>
    <div class="tl-g" style=${{ '--m': N }}><div class="tl-r tl-m"><span class="tl-n"></span><div class="tl-b tl-c">${months.map((m, i) => html`<span key=${m} class=${m.slice(0, 7) === now.slice(0, 7) ? 'now' : ''}>${showDate(m, { month: 'short' })}${i === 0 || m.slice(5, 7) === '01' ? html`<small>${m.slice(0, 4)}</small>` : null}</span>`)}</div></div>
      ${(all ? lanes : lanes.slice(0, LANES)).map(lane)}${now >= from && now < end ? html`<div class="tl-t" aria-hidden="true"><i style=${{ left: X(now) + '%' }}></i></div>` : null}</div>
    <footer class="legend"><span><i class="k-ev"></i>Zahlung oder Termin</span><span><i class="k-bar"></i>Laufzeit</span><span><i class="tl-k k-k"></i>Kündbar bis</span><span><i class="k-ev maybe"></i>noch unsicher</span><span class="grow"></span>${lanes.length > LANES ? html`<button type="button" class="lnk" onClick=${() => setAll(!all)}>${all ? 'Weniger Dokumentarten' : `${lanes.length - LANES} weitere Dokumentarten`}</button>` : null}${without > 0 ? html`<a href=${BASE + 'documents/none'}>${plural(without, 'Dokument', 'Dokumente')} ohne Schema</a>` : null}</footer></div>`;
}
