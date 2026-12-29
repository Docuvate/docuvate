// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Values to decide beside the page: one row each, and the place of the current one on the page. */
import { useEffect, useRef, useState } from 'react';

import { api } from '../../api/client.js';
import { IconBtn } from '../../components/kit.js';
import { PaneSection } from '../../components/parts.js';
import { fmtVal } from '../../components/ui.js';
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

/** `decide(row, yes)` stores the answer; `show(row)` marks the place, `open(row)` the field itself. */
export function ReviewList({ rows, decide, show, open }) {
  const list = useRef(null);
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState(null);
  const point = (row) => {
    setAt(row.f.key);
    show(row);
  };
  const answer = async (row, i, yes) => {
    setBusy(true);
    await decide(row, yes);
    setBusy(false);
    // On to the next one, so a row of values needs only one key.
    setTimeout(() => {
      const left = list.current?.children;
      const next = left?.[Math.min(i, left.length - 1)];
      if (next) (next.querySelector('.yes') ?? next.querySelector('button')).focus();
      else show(null);
    });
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
          <button
            class="review-v"
            onClick=${() => (row.f.foreign || row.s ? point(row) : open(row))}
          >
            <small>${row.f.label}${r.note ? ` · ${r.note}` : ''}</small>
            <span class=${r.empty ? 'muted' : 'num'}>${r.value}</span>
          </button>
          ${r.no ? html`<${IconBtn} n=${row.s ? 'x' : 'circle-off'} s=${16} label=${`${r.no}: ${row.f.label}`} title=${r.no} disabled=${busy} onClick=${() => answer(row, i, false)} />` : null}
          ${r.yes ? html`<${IconBtn} n="check" s=${16} class="yes" label=${`${r.yes}: ${row.f.label}`} title=${r.yes} disabled=${busy} onClick=${() => answer(row, i, true)} />` : null}
        </li>`;
      })}
    </ul></${PaneSection}
  >`;
}
