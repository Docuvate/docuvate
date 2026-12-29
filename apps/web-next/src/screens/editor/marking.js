// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Showing Docuvate a place in the document: words light up under the pointer, the frame says what it
 * reads while it is drawn, and a card beside it asks for whatever is still open. */
import { Fragment, useEffect, useRef, useState } from 'react';

import { api } from '../../api/client.js';
import { DateField } from '../../components/dateField.js';
import { Btn } from '../../components/kit.js';
import { Popover } from '../../components/popover.js';
import { FieldState, fmtVal } from '../../components/ui.js';
import { misfit, rankFields, textIn, wordAt, wordsIn } from '../../editor/marks.js';
import { html } from '../../lib/html.js';
import { parseDate, readValue } from '../../lib/values.js';
import { TYPE_NAME } from './types.js';

const NONE = [];

/** Follows the pointer until it is let go or taken away; `end` gets the last event. */
export function trackPointer(move, end) {
  const stop = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', last);
    window.removeEventListener('pointercancel', last);
  };
  const last = (e) => {
    stop();
    end(e);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', last);
  window.addEventListener('pointercancel', last);
  return stop;
}

/** The words of one page with their places; read again after an analysis (`stamp`). */
export function useWords(docId, page, on, stamp) {
  const [got, setGot] = useState({ words: NONE });
  useEffect(() => {
    if (!on) return undefined;
    let alive = true;
    api(`/documents/${docId}/layout/tokens?page=${page}`)
      .then((r) => alive && setGot({ page, words: r.tokens }))
      .catch(() => alive && setGot({ page, words: NONE }));
    return () => {
      alive = false;
    };
  }, [docId, page, on, stamp]);
  return got.page === page ? got.words : NONE;
}

const at = (b) => ({
  left: b.x * 100 + '%',
  top: b.y * 100 + '%',
  width: b.w * 100 + '%',
  height: b.h * 100 + '%',
});
const between = (a, b) => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  w: Math.abs(a.x - b.x),
  h: Math.abs(a.y - b.y),
});

/**
 * Takes the pointer on the page. `words`: what can be read there, empty for areas without a value.
 * `armed`: a tool is active, so a finger draws instead of scrolling. `field`: the field the place is
 * for. `open`: a drawn box still waiting for an answer, `anchor` a ref to it.
 */
export function MarkLayer({ words, reads, armed, field, open, anchor, onMark, onBlank }) {
  const [draft, setDraft] = useState(null);
  const [hover, setHover] = useState(null);
  const layer = useRef(null);
  const stop = useRef(null);
  useEffect(() => () => stop.current?.(), []);
  const pt = (e) => {
    const r = layer.current.getBoundingClientRect();
    const share = (v, size) => Math.min(1, Math.max(0, v / size));
    return { x: share(e.clientX - r.left, r.width), y: share(e.clientY - r.top, r.height) };
  };
  const down = (e) => {
    if (e.button !== 0) return;
    const from = pt(e);
    const draws = armed || e.pointerType === 'mouse';
    let box = null;
    const move = (ev) => {
      if (!draws || (!box && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4))
        return;
      box = between(from, pt(ev));
      setDraft(box);
    };
    const end = (ev) => {
      setDraft(null);
      if (ev.type !== 'pointerup') return;
      const word = !box && reads ? wordAt(words, from.x, from.y) : null;
      const found = box ?? word;
      const big = box && box.w >= 0.02 && box.h >= 0.012;
      if (found && (big || (reads && textIn(words, found)))) onMark(found);
      else if (!box) onBlank();
    };
    setHover(null);
    stop.current = trackPointer(move, end);
  };
  const box = draft ?? open;
  const lit = !reads ? NONE : box ? wordsIn(words, box) : NONE;
  const text = reads && draft ? textIn(words, draft) : '';
  const wrong = field && misfit(field, text);
  return html`<div
    ref=${layer}
    class=${'marks' + (armed ? ' armed' : '')}
    onPointerDown=${down}
    onPointerMove=${(e) => {
      if (!reads || draft || e.pointerType !== 'mouse') return;
      const p = pt(e);
      const w = wordAt(words, p.x, p.y);
      if (w?.x !== hover?.x || w?.y !== hover?.y) setHover(w);
    }}
    onPointerLeave=${() => setHover(null)}
  >
    ${hover && !box ? html`<div class="mark-w" style=${at(hover)}></div>` : null}
    ${lit.map((t, i) => html`<div key=${i} class="mark-w" style=${at({ x: t.x0, y: t.y0, w: t.x1 - t.x0, h: t.y1 - t.y0 })}></div>`)}
    ${box ? html`<div class=${'draw' + (box.x > 0.6 ? ' end' : '')} ref=${anchor} style=${at(box)}>${draft && reads ? html`<span class=${'mark-r' + (wrong ? ' bad' : '')}>${field && html`<b>${field.label}</b>`}<span class="cut">${text || 'Kein Text'}</span>${wrong && text ? html`<span>${wrong}</span>` : null}</span>` : null}</div>` : null}
  </div>`;
}

/** What to do now, while a tool is active. `field`: the one the next marked place is for. */
export const MarkGuide = ({ field, type, skip, absent, stop }) =>
  html`<div class="guide ui" role="status">
    <span><b>${field ? field.label : TYPE_NAME[type]}:</b> ${type === 'field' ? 'Wort anklicken oder Bereich ziehen' : 'Bereich ziehen'}</span>
    ${field ? html`<${Btn} kind="sm" onClick=${skip}>Überspringen</${Btn}>` : null}
    ${field && !field.optional && field.value == null ? html`<${Btn} kind="sm" onClick=${absent}>Nicht vorhanden</${Btn}>` : null}
    <${Btn} kind="sm" onClick=${stop}>Beenden</${Btn}>
  </div>`;

/** Asks for the field of a marked place, and for its value when the text there cannot be one. */
export function MarkCard({ anchor, text, fields, field, missing, save, close }) {
  const [picked, setPicked] = useState(field ?? null);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [val, setVal] = useState(text);
  const [error, setError] = useState(field ? misfit(field, text) : null);
  const first = useRef(null);
  useEffect(() => {
    // A finger should see the list, not the keyboard over it.
    const el = first.current?.querySelector('input');
    (matchMedia('(pointer: fine)').matches && el ? el : first.current)?.focus({
      preventScroll: true,
    });
    if (picked) el?.select();
  }, [picked]);
  const list = rankFields(fields, text).filter((f) =>
    f.label.toLowerCase().includes(q.trim().toLowerCase())
  );
  const choose = (f) => {
    const wrong = misfit(f, text);
    if (!wrong) return save(f.key);
    setPicked(f);
    setVal(text);
    setError(wrong);
  };
  const keys = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (!picked && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && list.length) {
      e.preventDefault();
      setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length);
    } else if (!picked && e.key === 'Enter' && list[active]) {
      e.preventDefault();
      choose(list[active]);
    }
  };
  const edit = (t) => {
    setVal(t);
    setError(null);
  };
  return html`<${Popover} anchor=${anchor} close=${close} class="mark-pop" role="dialog" aria-label=${picked ? 'Wert eintragen' : 'Feld wählen'} onKeyDown=${keys}><div ref=${first} tabIndex=${-1}>
    <p class="mark-t">${text ? html`„${text}“` : html`<span class="muted">Hier wurde kein Text erkannt.</span>`}</p>
    ${
      picked
        ? html`<form
            onSubmit=${(e) => {
              e.preventDefault();
              const r = readValue(picked.type, val, picked.cur);
              if (r.error) setError(r.error);
              else save(picked.key, r.text);
            }}
          >
            <label for="mark-value">${picked.label}</label>
            ${
              picked.type === 'date'
                ? html`<${DateField}
                    id="mark-value"
                    value=${parseDate(val)}
                    error=${error}
                    set=${(_, t) => edit(t)}
                  />`
                : html`<${Fragment}><input id="mark-value" class="input" aria-invalid=${!!error} value=${val} onInput=${(e) => edit(e.target.value)} />${error ? html`<small class="err" role="alert">${error}</small>` : null}</${Fragment}>`
            }
            <div class="btns">
              <${Btn} kind="sm primary" type="submit">Speichern</${Btn}><${Btn} kind="sm ghost" onClick=${() => setPicked(null)}>Anderes Feld</${Btn}>
            </div>
          </form>`
        : html`<input
              type="search"
              role="combobox"
              aria-expanded="true"
              aria-controls="mark-fields"
              aria-activedescendant=${list[active] ? 'mark-f-' + list[active].key : undefined}
              aria-label="Welches Feld ist das?"
              placeholder="Welches Feld ist das?"
              value=${q}
              onChange=${(e) => {
                setQ(e.target.value);
                setActive(0);
              }}
            />
            <div role="listbox" id="mark-fields" aria-label="Felder">
              ${list.map((f, i) => html`<div role="option" id=${'mark-f-' + f.key} key=${f.key} aria-selected=${i === active} ref=${(el) => i === active && el?.scrollIntoView({ block: 'nearest' })} onPointerMove=${() => i !== active && setActive(i)} onClick=${() => choose(f)}><${FieldState} f=${f} /><span class="cut">${f.label}</span>${f.value != null ? html`<small class="cut">ersetzt ${fmtVal(f)}</small>` : null}</div>`)}
            </div>
            ${list.length ? null : html`<p class="menu-p">Kein Feld gefunden.</p>`}${missing}`
    }
  </div></${Popover}>`;
}
