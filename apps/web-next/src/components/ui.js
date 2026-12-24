// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Small shared widgets: badges, values, task rows, not-found. */
import { Fragment } from 'react';

import { fieldText } from '../lib/values.js';
import { BASE, Icon, html } from '../lib/html.js';
import { STATE } from '../state/fieldTypes.js';
import { Topbar } from './shell.js';

/* ---------- shared bits ---------- */
export const Badge = ({ state }) => {
  const s = STATE[state];
  return html`<span class=${'badge ' + s.cls}><span class="state-dot" style=${{ background: s.dot }}></span>${s.label}</span>`;
};

export const Toggle = ({ on, set, label }) =>
  html`<button class="toggle" role="switch" aria-checked=${on} aria-label=${label} onClick=${() => set(!on)}></button>`;

export function confTone(c) {
  return c >= 0.9 ? 'b-ok' : c >= 0.75 ? 'b-warn' : 'b-acc';
}

export const ValState = ({ st, conf }) => {
  const map = {
    confirmed: ['var(--dv-color-ok)', 'Bestätigt'],
    corrected: ['var(--dv-color-ok)', 'Korrigiert'],
    extracted: [
      conf >= 0.85 ? 'var(--dv-color-text-muted)' : 'var(--dv-color-warn)',
      conf >= 0.85 ? 'Erkannt' : 'Unsicher',
    ],
    suggested: ['var(--dv-color-warn)', 'Vorschlag'],
    missing: ['var(--dv-color-error-text)', 'Fehlt'],
    rejected: ['var(--dv-color-text-subtle)', 'Verworfen'],
  };
  const [c, l] = map[st] || map.extracted;
  return html`<span title=${l} class="val-state" style=${{ background: c }}></span>`;
};

export const fmtVal = (fl) => fieldText(fl) || '—';

export function NotFound({
  crumbs = [{ t: 'Nicht gefunden' }],
  title = 'Diese Seite gibt es nicht',
  text = 'Die Adresse ist falsch geschrieben oder die Seite wurde verschoben.',
  back = 'overview',
  backLabel = 'Zur Übersicht',
}) {
  return html`<${Fragment}><${Topbar} crumbs=${crumbs} /><div class="content ui"><div class="page"><div class="empty" role="alert"><span class="empty-i"><${Icon} n="map-pin-off" s=${24} /></span><h1>${title}</h1><p>${text}</p><a class="btn primary" href=${BASE + back}>${backLabel}</a></div></div></div></${Fragment}>`;
}
