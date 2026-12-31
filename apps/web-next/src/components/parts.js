// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Building blocks that inform and sort: notice, message, tag, progress, search, filter, list bar, tabs, drop zone. */
import { Fragment, useRef } from 'react';
import { Icon, html } from '../lib/html.js';
import { Badge, Btn, Dot, Empty, IconBtn, Seg } from './kit.js';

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
    >${c && html`<${Dot} c=${c} />`}<span>${children}</span>${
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

/** On a schema or label that was taken over from the marketplace. */
export const FromMarket = () =>
  html`<${Badge} title="Aus dem Marktplatz übernommen">Marktplatz</${Badge}>`;

/**
 * An entry of a card grid (`tgrid`). With `href` or `onClick` the whole card opens it and reacts to the
 * pointer; other links and buttons on the card keep working. `side` stands next to the name.
 */
export const Card = ({ icon, title, sub, side, href, onClick, children }) =>
  html`<div class=${'box schc' + (href || onClick ? ' go' : '')}>
    <span class="tc-h"
      >${icon ? html`<span class="ic"><${Icon} n=${icon} s=${18} /></span>` : null}<span class="tc-n"
        >${
          href
            ? html`<a class="schc-go" href=${href}>${title}</a>`
            : onClick
              ? html`<button type="button" class="schc-go" onClick=${onClick}>${title}</button>`
              : title
        }${sub ? html`<small>${sub}</small>` : null}</span
      >${side}</span
    >${children}
  </div>`;

/** Above a list that shows as cards or as rows: search, filters as `children`, the view on the right. */
export const ListBar = ({
  label,
  q,
  setQ,
  view,
  setView,
  viewLabel = 'Ansicht',
  views = [
    ['cards', 'Karten'],
    ['list', 'Liste'],
  ],
  children,
  ...p
}) =>
  html`<div class="bar-t">
    <${Search} ...${p} label=${label} value=${q} set=${setQ} />${children}<span class="grow"></span
    ><${Seg} label=${viewLabel} value=${view} set=${setView} items=${views} />
  </div>`;

/** Nothing fits search and filter; one step shows everything again. */
export const NoHits = ({
  title = 'Keine Treffer',
  text,
  reset,
  resetLabel = 'Suche zurücksetzen',
}) =>
  html`<${Empty} icon="search" title=${title}><p>${text}</p><${Btn} onClick=${reset}>${resetLabel}</${Btn}></${Empty}>`;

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

/** One section of the panel next to a document. `right` stands at the end of its head. */
export const PaneSection = ({ title, right, children }) =>
  html`<section class="pane-s"><h3 class="pane-h">${title}${right ? html`<span class="r">${right}</span>` : null}</h3>${children ? html`<div class="pane-b">${children}</div>` : null}</section>`;
/** Rows of a section: `[name, field, id of the field]`. What belongs to a field stands below it. */
export const Props = ({ rows }) =>
  html`<dl class="kv props">
    ${rows.filter(Boolean).map(
      ([name, field, id]) =>
        html`<${Fragment} key=${name}><dt>${id ? html`<label for=${id}>${name}</label>` : name}</dt><dd>${field}</dd></${Fragment}>`
    )}
  </dl>`;
