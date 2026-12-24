// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Building blocks that inform and sort: notice, message, tag, progress, search, filter, tabs, drop zone. */
import { useRef } from 'react';
import { Icon, html } from '../lib/html.js';
import { Btn, Dot, IconBtn } from './kit.js';

/** Something to know at this place. `tone`: warn or err; neutral without one. `acts`: buttons on the right. */
export const Note = ({ tone, icon, acts, children, ...p }) =>
  html`<div
    role=${tone === 'err' ? 'alert' : undefined}
    ...${p}
    class=${`note ${tone ? tone + '-n' : ''} ${p.class || ''}`}
  >
    <${Icon} n=${icon ?? (tone ? 'triangle-alert' : 'info')} />
    <div>${children}</div>
    ${acts}
  </div>`;

/** The short message after an action, with a way back where there is one. */
export const Toast = ({
  text,
  undo,
  close,
  undoLabel = 'Rückgängig',
  closeLabel = 'Meldung schließen',
}) =>
  html`<div class="toast">
    <span>${text}</span>${
      undo
        ? html`<${Btn} onClick=${() => {
            undo();
            close();
          }}>${undoLabel}</${Btn}>`
        : null
    }<${IconBtn} n="x" s=${16} label=${closeLabel} onClick=${close} />
  </div>`;

/** A short word attached to something, such as a label. `c`: its colour, `remove`: takes it off. */
export const Tag = ({ c, remove, removeLabel = 'Entfernen', children }) =>
  html`<span class="tagc"
    >${c && html`<${Dot} c=${c} />`}${children}${
      remove &&
      html`<button type="button" aria-label=${removeLabel} onClick=${remove}>
        <${Icon} n="x" s=${14} />
      </button>`
    }</span
  >`;

/** A share from 0 to 1. `tone`: ok, warn or err; without one it shows progress. */
export const Bar = ({ value, tone = '', ...p }) =>
  html`<span aria-hidden="true" ...${p} class=${'bar ' + tone}
    ><i style=${{ width: Math.round(Math.min(1, Math.max(0, value)) * 100) + '%' }}></i
  ></span>`;

export const Search = ({ label, value, set, placeholder = 'Suchen' }) =>
  html`<label class="search"
    ><${Icon} n="search" /><input
      type="search"
      aria-label=${label}
      placeholder=${placeholder}
      value=${value}
      onChange=${(e) => set(e.target.value)}
  /></label>`;

/** Narrows a list down; wraps where `Seg` would run out of room. An array as `value` allows several. */
export const Filter = ({ items, value, set, label }) =>
  html`<div class="chips" role="group" aria-label=${label}>
    ${items.map(([id, name]) => html`<button type="button" key=${id} class="fchip" aria-pressed=${[].concat(value).includes(id)} onClick=${() => set(id)}>${name}</button>`)}
  </div>`;

/** Parts of one page, each with its own address. `items`: `[id, name, href, count]`. */
export const Tabs = ({ items, value, label }) =>
  html`<nav class="tabs" aria-label=${label}>
    ${items.map(
      ([id, name, href, count]) =>
        html`<a key=${id} aria-current=${value === id ? 'page' : undefined} href=${href}
          >${name}${count == null ? null : html` <span class="soft num">${count}</span>`}</a
        >`
    )}
  </nav>`;

/** Takes files by dragging or from the file dialog; `add` gets them as a list. */
export function DropZone({ over, busy, title, busyTitle, hint, action, add }) {
  const pick = useRef(null);
  return html`<div class=${'dropz' + (over ? ' on' : '')} aria-busy=${!!busy}><${Icon} n=${busy ? 'loader' : 'file-up'} s=${28} /><b>${busy ? busyTitle : title}</b><span>${hint}</span><${Btn} kind="primary" disabled=${busy} onClick=${() => pick.current.click()}>${action}</${Btn}><input ref=${pick} type="file" multiple hidden onChange=${(
    e
  ) => {
    const files = [...e.target.files];
    e.target.value = '';
    add(files);
  }} /></div>`;
}
