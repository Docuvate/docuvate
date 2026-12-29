// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* A table on the page: its lines, and once it is chosen its cells and lines to work with. */
import { Fragment } from 'react';

import { html } from '../../lib/html.js';

const pct = (v) => v * 100 + '%';

/** `onLine(event, axis, index)` starts moving an inner line, `dropLine(axis, index)` removes it; without
 * `onLine` the lines stay where they are. */
export function TableGrid({
  table: { cols, rows, roles = {}, merges = [] },
  open,
  cell,
  onCell,
  onLine,
  dropLine,
}) {
  const xs = [0, ...cols, 1];
  const ys = [0, ...rows, 1];
  const cells = ys.slice(1).flatMap((y1, r) =>
    xs.slice(1).map((next, c) => {
      const merged = merges.find((m) => m.r === r && m.c === c);
      const x1 = merged ? xs[Math.min(c + merged.cs, xs.length - 1)] : next;
      const on = cell?.r === r && cell.c === c;
      return html`<div
        key=${r + '-' + c}
        class=${on ? 'cellsel' : ''}
        style=${{ position: 'absolute', left: pct(xs[c]), top: pct(ys[r]), width: pct(x1 - xs[c]), height: pct(y1 - ys[r]), cursor: 'cell' }}
        onMouseDown=${(e) => {
          e.stopPropagation();
          onCell({ r, c });
        }}
      ></div>`;
    })
  );
  const grab = (axis, side) => (v, i) =>
    html`<div
      key=${axis + i}
      class=${'grab ' + axis}
      title="Ziehen verschiebt die Grenze, ein Doppelklick entfernt sie"
      style=${{ [side]: pct(v) }}
      onMouseDown=${(e) => e.stopPropagation()}
      onPointerDown=${(e) => onLine(e, axis, i)}
      onDoubleClick=${() => dropLine(axis, i)}
    ></div>`;
  return html`<${Fragment}>
    ${cols.map((c, i) => html`<div key=${'c' + i} class="vline" style=${{ left: pct(c) }}></div>`)}
    ${rows.map((r, i) => html`<div key=${'r' + i} class="hline" style=${{ top: pct(r), borderTopStyle: roles[i] === 'header' ? 'solid' : 'dashed' }}></div>`)}
    ${open ? cells : null}
    ${open && onLine ? [...cols.map(grab('cols', 'left')), ...rows.map(grab('rows', 'top'))] : null}
  </${Fragment}>`;
}
