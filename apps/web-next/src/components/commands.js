// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Search field over the page whose hits are opened with the keyboard. */
import { useRef, useState } from 'react';

import { Icon, html } from '../lib/html.js';
import { Dialog } from './kit.js';

/** `results`: `{ t, icon, why, run }`, the best first. The caller searches and keeps `q`. */
export function Commands({
  title,
  label,
  placeholder,
  q,
  setQ,
  results,
  close,
  closeLabel = 'Suche schließen',
  none = (text) => `Keine Treffer für „${text}“.`,
  keys = '↑↓ wählen · Enter öffnen',
}) {
  const [i, setI] = useState(0);
  const box = useRef(null);
  const shown = results.slice(0, 15);
  const run = (r) => {
    close();
    r.run();
  };
  const key = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = Math.max(0, Math.min(shown.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
      setI(n);
      box.current.children[n]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && shown[i]) {
      e.preventDefault();
      run(shown[i]);
    }
  };
  return html`<${Dialog} bare title=${title} onClose=${close}>
    <div class="pal-q"><${Icon} n="search" s=${18} /><input type="text" autoFocus aria-label=${label} placeholder=${placeholder} value=${q} onChange=${(
      e
    ) => {
      setQ(e.target.value);
      setI(0);
    }} onKeyDown=${key} /><button type="button" class="esc" aria-label=${closeLabel} onClick=${close}><kbd>Esc</kbd></button></div>
    <div class="pal-r" ref=${box}>${shown.map(
      (r, k) =>
        html`<button
          type="button"
          key=${k}
          class=${k === i ? 'on' : ''}
          onMouseMove=${() => i !== k && setI(k)}
          onClick=${() => run(r)}
        >
          <${Icon} n=${r.icon} /><span><span>${r.t}</span><small>${r.why}</small></span>
        </button>`
    )}</div>
    ${shown.length ? null : html`<p class="soft pal-0">${none(q)}</p>`}
    <div class="pal-f">${keys}</div></${Dialog}>`;
}
