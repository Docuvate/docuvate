// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { html } from '../../lib/html.js';

/** Edge of a pane beside the page; `right`: the pane lies to its right. */
export const Resizer = ({ label, width, set, right }) =>
  html`<div
    class="resizer"
    role="separator"
    aria-orientation="vertical"
    aria-label=${label}
    onMouseDown=${(e) => {
      const from = e.clientX;
      const el = e.currentTarget;
      el.classList.add('drag');
      const move = (ev) => {
        const by = ev.clientX - from;
        set(Math.max(180, Math.min(460, right ? width - by : width + by)));
      };
      const up = () => {
        el.classList.remove('drag');
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', up);
      };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
    }}
  ></div>`;
