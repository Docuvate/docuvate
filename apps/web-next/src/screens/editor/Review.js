// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Values to decide beside the page: one row each, and the place of the current one on the page. */
import { useEffect, useRef, useState } from 'react';

import { api } from '../../api/client.js';
import { DateField } from '../../components/dateField.js';
import { Btn, IconBtn } from '../../components/kit.js';
import { PaneSection } from '../../components/parts.js';
import { fmtVal } from '../../components/ui.js';
import { fieldText, parseDate, readValue } from '../../lib/values.js';
import { html } from '../../lib/html.js';

/** Proposed values of the model under review. Nothing is written until someone accepts one. */
export function useSuggestions(docId, docState, toast, reload) {
  const [items, setItems] = useState([]);
  const [labels, setLabels] = useState({});
  const load = () =>
    api(`/documents/${docId}/ml-suggestions`)
      .then(setItems)
      .catch(() => setItems([]));
  useEffect(() => {
    setItems([]);
    load();
  }, [docId, docState]);
  useEffect(() => {
    if (!items.length) return;
    api('/recognized-fields')
      .then((r) => setLabels(Object.fromEntries(r.items.map((f) => [f.key, f.label]))))
      .catch(() => {});
  }, [items.length > 0]);
  const decide = async (s, decision) => {
    try {
      await api(`/documents/${docId}/ml-suggestions/${s.id}/${decision}`, { method: 'POST' });
      if (decision === 'accept') await reload();
    } catch (e) {
      toast(`Nicht gespeichert: ${e.message}`);
    }
    await load();
  };
  return { items, labels, decide };
}

/** What a row says and what can be done with it. */
function rowOf({ f, s }) {
  if (s) return { value: s.value, yes: 'Übernehmen', no: 'Verwerfen' };
  if (f.value == null) return { value: 'fehlt', empty: true, no: 'Nicht vorhanden' };
  if (f.bad) return { value: fmtVal(f), note: 'Passt nicht zum Feld' };
  return { value: fmtVal(f), yes: 'Bestätigen' };
}

/** A value typed over what was read, or the way to point at its place on the page instead. */
function Correction({ row: { f, s }, save, mark, close }) {
  const [val, setVal] = useState(s ? s.value : fieldText(f));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const edit = (text) => {
    setVal(text);
    setError(null);
  };
  const submit = async (e) => {
    e.preventDefault();
    const read = readValue(f.type, val, f.cur);
    if (read.error) return setError(read.error);
    setBusy(true);
    const ok = await save(read.text);
    setBusy(false);
    if (ok) close();
  };
  return html`<form
    class="review-fix"
    onSubmit=${submit}
    onKeyDown=${(e) => e.key === 'Escape' && !e.defaultPrevented && close()}
  >
    ${
      f.type === 'date'
        ? html`<${DateField}
            autoFocus
            label=${f.label}
            value=${parseDate(val) || ''}
            error=${error}
            set=${(_, text) => edit(text)}
          />`
        : html`<input
            class="input"
            aria-label=${f.label}
            aria-invalid=${!!error}
            autoFocus
            value=${val}
            onInput=${(e) => edit(e.target.value)}
          />`
    }
    ${error && f.type !== 'date' ? html`<small class="err" role="alert">${error}</small>` : null}
    <div class="btns">
      <${Btn} type="submit" kind="primary sm" disabled=${busy}>Speichern</${Btn}>
      <${Btn} kind="sm" icon="crosshair" onClick=${mark}>Im Dokument markieren</${Btn}>
      <${Btn} kind="sm ghost" onClick=${close}>Abbrechen</${Btn}>
    </div>
  </form>`;
}

/** `decide(row, yes)` stores the answer, `correct(row, text)` another value; `show(row)` marks the
 * place and `mark(row)` asks for a new one on the page. */
export function ReviewList({ rows, decide, correct, show, mark }) {
  const list = useRef(null);
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState(null);
  const [fix, setFix] = useState(null);
  const point = (row) => {
    setAt(row.f.key);
    show(row);
  };
  // On to the next one, so a row of values needs only one key.
  const goOn = (i) =>
    setTimeout(() => {
      const left = list.current?.children;
      const next = left?.[Math.min(i, left.length - 1)];
      if (next) (next.querySelector('.yes') ?? next.querySelector('button')).focus();
      else show(null);
    });
  const answer = async (row, i, yes) => {
    setBusy(true);
    await decide(row, yes);
    setBusy(false);
    goOn(i);
  };
  const toggle = (row) => {
    point(row);
    setFix(fix === row.f.key ? null : row.f.key);
  };
  return html`<${PaneSection} title="Zu prüfen" right=${rows.length}
    ><ul class="review" ref=${list}>
      ${rows.map((row, i) => {
        const r = rowOf(row);
        return html`<li
          key=${row.f.key}
          class=${at === row.f.key ? 'on' : ''}
          onFocus=${() => point(row)}
        >
          <button class="review-v" onClick=${() => (row.f.foreign ? point(row) : toggle(row))}>
            <small>${row.f.label}${r.note ? ` · ${r.note}` : ''}</small>
            <span class=${r.empty ? 'muted' : 'num'}>${r.value}</span>
          </button>
          ${row.f.foreign ? null : html`<${IconBtn} n="pencil" s=${16} label=${`Korrigieren: ${row.f.label}`} title="Korrigieren" aria-expanded=${fix === row.f.key} onClick=${() => toggle(row)} />`}
          ${r.no ? html`<${IconBtn} n=${row.s ? 'x' : 'circle-off'} s=${16} label=${`${r.no}: ${row.f.label}`} title=${r.no} disabled=${busy} onClick=${() => answer(row, i, false)} />` : null}
          ${r.yes ? html`<${IconBtn} n="check" s=${16} class="yes" label=${`${r.yes}: ${row.f.label}`} title=${r.yes} disabled=${busy} onClick=${() => answer(row, i, true)} />` : null}
          ${
            fix === row.f.key
              ? html`<${Correction}
                  row=${row}
                  save=${async (text) => {
                    const ok = await correct(row, text);
                    if (ok) goOn(i);
                    return ok;
                  }}
                  mark=${() => {
                    setFix(null);
                    mark(row);
                  }}
                  close=${() => setFix(null)}
                />`
              : null
          }
        </li>`;
      })}
    </ul></${PaneSection}
  >`;
}
