// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Date field: type the date or pick it in a calendar. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { html } from '../lib/html.js';
import {
  BAD_DATE,
  addDays,
  monthGrid,
  shiftMonth,
  showDate,
  today,
  typedDate,
  weekStart,
} from '../lib/values.js';
import { Btn, IconBtn } from './kit.js';

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  showDate(`2026-${String(i + 1).padStart(2, '0')}-01`, { month: 'long' })
);
// 5 January 2026 is a Monday.
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => addDays('2026-01-05', i));
const YEARS = Array.from({ length: 201 }, (_, i) => 1900 + i);
const GAP = 8;

/**
 * `value` is an ISO date or ''. `set(iso, text)` runs with every change: `iso` is '' for an empty
 * field and null while the text is no date. `commit(iso)` runs once an entry is finished (Enter,
 * leaving the field, a day in the calendar), for places that save at once. `label` names the field
 * for screen readers; the visible name stands outside, as with every other field.
 */
export function DateField({ value, set, commit, label, error, disabled, ...p }) {
  const [text, setText] = useState(value ? showDate(value) : ''),
    [left, setLeft] = useState(false),
    [open, setOpen] = useState(false);
  const root = useRef(null);
  const iso = typedDate(text);
  useEffect(() => {
    if ((value || '') !== (typedDate(text) || '')) setText(value ? showDate(value) : '');
  }, [value]);

  const change = (next) => {
    setText(next);
    setLeft(false);
    const day = typedDate(next);
    set?.(day, day ? showDate(day) : next);
  };
  const finish = (day) => {
    if (day !== null && day !== (value || '')) commit?.(day);
  };
  const close = (focus) => {
    setOpen(false);
    if (focus) root.current.querySelector(focus).focus();
  };
  const pick = (day) => {
    change(day && showDate(day));
    finish(day);
    // On a touch screen the text field would bring up the keyboard.
    close(matchMedia('(pointer: coarse)').matches ? 'button' : 'input');
  };
  const problem = error || (left && iso === null ? BAD_DATE : null);
  return html`<span
    class="date"
    ref=${root}
    onBlur=${(e) => {
      if (e.target.matches('.date > input')) {
        if (iso) setText(showDate(iso));
        finish(iso);
      }
      if (!root.current.contains(e.relatedTarget)) setLeft(true);
    }}
  >
    <input
      placeholder="31.01.2027"
      autocomplete="off"
      ...${p}
      class="input"
      aria-label=${label}
      aria-invalid=${!!problem}
      disabled=${disabled}
      value=${text}
      onChange=${(e) => change(e.target.value)}
      onKeyDown=${(e) => {
        if (e.key === 'ArrowDown' && e.altKey) {
          e.preventDefault();
          setOpen(true);
        } else if (e.key === 'Enter') finish(iso);
        p.onKeyDown?.(e);
      }}
    /><${IconBtn}
      n="calendar"
      label=${label ? `Kalender öffnen: ${label}` : 'Kalender öffnen'}
      title="Kalender öffnen"
      aria-haspopup="dialog"
      aria-expanded=${open}
      disabled=${disabled}
      onClick=${() => setOpen(!open)}
    />
    ${problem ? html`<small class="err" role="alert">${problem}</small>` : null}
    ${open ? html`<${Calendar} anchor=${root} value=${iso || ''} pick=${pick} close=${(back) => close(back && 'button')} />` : null}
  </span>`;
}

function Calendar({ anchor, value, pick, close }) {
  const [day, setDay] = useState(value || today()),
    [place, setPlace] = useState(null);
  const pop = useRef(null),
    // Arrow keys take the focus along; the buttons and lists of the head keep theirs.
    follow = useRef(true);
  useLayoutEffect(() => {
    const put = () => {
      const r = anchor.current.getBoundingClientRect(),
        { offsetWidth: w, offsetHeight: h } = pop.current;
      const below = r.top < innerHeight - r.bottom || r.top < h + GAP;
      const top = below ? r.bottom + GAP / 2 : r.top - h - GAP / 2;
      setPlace({
        left: Math.max(GAP, Math.min(r.right - w, innerWidth - w - GAP)),
        top: Math.max(GAP, Math.min(top, innerHeight - h - GAP)),
      });
    };
    const out = (e) => {
      if (!pop.current?.contains(e.target) && !anchor.current?.contains(e.target)) close();
    };
    const away = () => close();
    put();
    addEventListener('pointerdown', out, true);
    addEventListener('scroll', put, true);
    addEventListener('resize', put);
    addEventListener('docuvate:navigate', away);
    return () => {
      removeEventListener('pointerdown', out, true);
      removeEventListener('scroll', put, true);
      removeEventListener('resize', put);
      removeEventListener('docuvate:navigate', away);
    };
  }, []);
  useEffect(() => {
    if (!follow.current || !place) return;
    pop.current.querySelector('[role=gridcell][tabindex="0"]').focus({ preventScroll: true });
    follow.current = false;
  }, [day, !!place]);

  const move = (next) => {
    follow.current = true;
    setDay(next);
  };
  const steps = {
    ArrowLeft: () => addDays(day, -1),
    ArrowRight: () => addDays(day, 1),
    ArrowUp: () => addDays(day, -7),
    ArrowDown: () => addDays(day, 7),
    Home: () => weekStart(day),
    End: () => addDays(weekStart(day), 6),
    PageUp: (e) => shiftMonth(day, e.shiftKey ? -12 : -1),
    PageDown: (e) => shiftMonth(day, e.shiftKey ? 12 : 1),
  };
  const key = (e) => {
    // A dialog around the field keeps its own Escape and Tab handling out of the calendar.
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    } else if (e.key === 'Tab') {
      const all = [...pop.current.querySelectorAll('button,select')].filter((x) => x.tabIndex >= 0);
      const edge = e.shiftKey ? all[0] : all.at(-1);
      if (document.activeElement !== edge) return;
      e.preventDefault();
      (e.shiftKey ? all.at(-1) : all[0]).focus();
    }
  };
  const [year, month] = day.split('-').map(Number);
  const years = YEARS.includes(year) ? YEARS : [...YEARS, year].sort((a, b) => a - b);
  const days = monthGrid(day);
  const name = showDate(day, { month: 'long', year: 'numeric' });
  return createPortal(
    html`<div
      ref=${pop}
      class="pop ui date-pop"
      role="dialog"
      aria-label="Datum wählen"
      style=${place ?? { visibility: 'hidden' }}
      onKeyDown=${key}
      onClick=${(e) => e.stopPropagation()}
    >
      <div class="date-h">
        <${IconBtn} n="chevron-left" label="Voriger Monat" onClick=${() => setDay(shiftMonth(day, -1))} />
        <select
          aria-label="Monat"
          value=${month}
          onChange=${(e) => setDay(shiftMonth(day, e.target.value - month))}
        >
          ${MONTHS.map((m, i) => html`<option key=${m} value=${i + 1}>${m}</option>`)}
        </select>
        <select
          aria-label="Jahr"
          value=${year}
          onChange=${(e) => setDay(shiftMonth(day, (e.target.value - year) * 12))}
        >
          ${years.map((y) => html`<option key=${y}>${y}</option>`)}
        </select>
        <${IconBtn} n="chevron-right" label="Nächster Monat" onClick=${() => setDay(shiftMonth(day, 1))} />
      </div>
      <span class="sr" aria-live="polite">${name}</span>
      <div
        role="grid"
        aria-label=${name}
        onKeyDown=${(e) => {
          if (!steps[e.key]) return;
          e.preventDefault();
          move(steps[e.key](e));
        }}
      >
        <div role="row">
          ${WEEKDAYS.map((d) => html`<span key=${d} role="columnheader" aria-label=${showDate(d, { weekday: 'long' })}>${showDate(d, { weekday: 'short' })}</span>`)}
        </div>
        ${[0, 7, 14, 21, 28, 35].map(
          (at) =>
            html`<div key=${at} role="row">
              ${days
                .slice(at, at + 7)
                .map(
                  (d) =>
                    html`<button
                      type="button"
                      key=${d}
                      role="gridcell"
                      class=${d.slice(0, 7) === day.slice(0, 7) ? '' : 'other'}
                      tabindex=${d === day ? 0 : -1}
                      aria-selected=${d === value}
                      aria-current=${d === today() ? 'date' : undefined}
                      aria-label=${showDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                      onClick=${() => pick(d)}
                    >
                      ${Number(d.slice(8))}
                    </button>`
                )}
            </div>`
        )}
      </div>
      <div class="date-f">
        <${Btn} kind="ghost sm" onClick=${() => pick(today())}>Heute</${Btn}>${value ? html`<${Btn} kind="ghost sm" onClick=${() => pick('')}>Leeren</${Btn}>` : null}
      </div>
    </div>`,
    document.body
  );
}
