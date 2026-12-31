// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { html } from '../../lib/html.js';

/** One setting: name and explanation on the left, what to do on the right. */
export const Row = ({ n, d, children }) =>
  html`<div class="srow">
    <div>
      <div class="n">${n}</div>
      <div class="d">${d}</div>
    </div>
    ${children}
  </div>`;

/** A card for things that belong together: the head says what it is, below sit its devices. */
export const Group = ({ n, badge, d, act, children }) =>
  html`<section class="panel sgroup" aria-label=${n}>
    <${Row} n=${html`${n}${badge}`} d=${d}>${act}</${Row}>
    ${children}
  </section>`;
