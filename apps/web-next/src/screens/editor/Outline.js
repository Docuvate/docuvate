// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Left pane of the editor: page previews and the outline of the whole document. */
import { Fragment, useEffect, useRef, useState } from 'react';

import { outline } from '../../editor/objects.js';
import { html } from '../../lib/html.js';
import { TYPE_COLOR, TYPE_NAME } from './types.js';

/** Keeps the open page in view when it changes elsewhere. */
function useInView(open) {
  const ref = useRef(null);
  useEffect(() => {
    if (open) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [open]);
  return ref;
}

function Thumb({ n, open, load, onOpen }) {
  const ref = useInView(open);
  const [img, setImg] = useState(null);
  // Drawn only once it comes into view: a long document costs nothing until someone scrolls.
  useEffect(() => {
    let alive = true;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        load(n)
          .then((p) => alive && setImg(p))
          .catch(() => {});
      },
      { rootMargin: '300px' }
    );
    seen.observe(ref.current);
    return () => {
      alive = false;
      seen.disconnect();
    };
  }, [load, n]);
  return html`<button ref=${ref} class=${open ? 'on' : ''} aria-current=${open ? 'page' : undefined} onClick=${() => onOpen(n)}>
    <span class="paper" style=${{ aspectRatio: 1 / (img?.ratio ?? 1.414) }}>${img ? html`<img src=${img.src} alt="" draggable="false" />` : null}</span><span class="num">Seite ${n}</span></button>`;
}

export const Thumbs = ({ count, page, load, onOpen }) =>
  html`<div class="thumbs">${Array.from({ length: count }, (_, i) => html`<${Thumb} key=${i} n=${i + 1} open=${page === i + 1} load=${load} onOpen=${onOpen} />`)}</div>`;

function PageGroup({ group, open, sel, onPage, onPick }) {
  const ref = useInView(open);
  return html`<${Fragment}><button ref=${ref} class=${'opage' + (open ? ' open' : '')} aria-current=${open ? 'page' : undefined} onClick=${() => onPage(group.page)}><span>Seite ${group.page}</span>${group.more ? html`<small title="Textblöcke, Tabellen, Bilder und Felder dieser Seite">+${group.more}</small>` : null}</button>
    ${group.items.map(
      (o) =>
        html`<button key=${o.id} class=${(o.type === 'heading' ? 'o-head' : '') + (sel === o.id ? ' on' : '')} title=${TYPE_NAME[o.type] + ': ' + o.label} style=${{ paddingLeft: o.type === 'heading' && (o.level ?? 2) < 2 ? 18 : 30 }} onClick=${() => onPick(o)}><span class="sw" style=${{ background: TYPE_COLOR[o.type] }}></span><span class="cut">${o.label}</span>${o.manual ? html`<small>manuell</small>` : null}</button>`
    )}</${Fragment}>`;
}

/** Section headings of every page; the open page also lists its other objects. */
export const Outline = ({ objs, count, page, sel, onPage, onPick }) =>
  html`<div class="outline" style=${{ padding: 'var(--dv-space-xs)' }}>${outline(objs, count, page).map(
    (group) =>
      html`<${PageGroup} key=${group.page} group=${group} open=${group.page === page} sel=${sel} onPage=${onPage} onPick=${onPick} />`
  )}</div>`;
