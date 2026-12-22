// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Small shared widgets: badges, values, task rows, not-found. */
import { Fragment } from 'react';

import { fmtDate, fmtMoney, fmtNum } from '../lib/format.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { useApp } from '../state/context.js';
import { STAGES, STATE } from '../state/fieldTypes.js';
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
    confirmed: ['var(--ok)', 'Bestätigt'],
    corrected: ['var(--ok)', 'Korrigiert'],
    extracted: [
      conf >= 0.85 ? 'var(--text-2)' : 'var(--warn)',
      conf >= 0.85 ? 'Erkannt' : 'Unsicher',
    ],
    suggested: ['var(--warn)', 'Vorschlag'],
    missing: ['var(--err)', 'Fehlt'],
    rejected: ['var(--muted)', 'Verworfen'],
  };
  const [c, l] = map[st] || map.extracted;
  return html`<span title=${l} class="val-state" style=${{ background: c }}></span>`;
};

export function fmtVal(fl) {
  if (fl.value == null) return '—';
  if (fl.cur || (fl.money && typeof fl.value === 'number')) return fmtMoney(fl.value, fl.cur);
  if (fl.unit) return `${fmtNum(fl.value)} ${fl.unit}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(fl.value))) return fmtDate(fl.value);
  return String(fl.value);
}

export const TONE = {
  err: ['var(--err-soft)', 'var(--err)'],
  warn: ['var(--warn-soft)', 'var(--warn)'],
  acc: ['var(--accent-soft)', 'var(--accent-h)'],
  info: ['var(--info-soft)', 'var(--info)'],
};

export function TaskRow({ it }) {
  const { A } = useApp();
  const [bg, fg] = TONE[it.tone];
  const go = () => {
    if (it.field) nav('review/' + it.id.replace(':', '~'));
    else if (it.kind === 'error') A.retry(it.doc.id);
    else if (it.kind === 'duplicate') nav('duplicates');
    else nav('doc/' + it.doc.id);
  };
  const action = {
    error: 'Erneut versuchen',
    duplicate: 'Vergleichen',
    classify: 'Zuordnen',
    missing: 'Ergänzen',
    uncertain: 'Prüfen',
  }[it.kind];
  return html`<div class="task"><div class="ti" style=${{ background: bg, color: fg }}><${Icon} n=${it.icon} /></div>
    <div><div class="tt">${it.title}</div><div class="td">${it.detail}</div></div>
    <button class="btn sm" onClick=${go}>${action}</button></div>`;
}

export function JobRow({ d }) {
  const { A } = useApp();
  const stage = d.state === 'queued' ? -1 : d.state === 'failed' ? 1 : (d.stage ?? 2);
  return html`<div class="job"><a href=${BASE + 'doc/' + d.id} style=${{ color: 'inherit', textDecoration: 'none', fontWeight: 500 }}>${d.title}</a>
    <span>${d.state === 'failed' ? html`<button class="btn sm" onClick=${() => A.retry(d.id)}>Erneut versuchen</button>` : html`<span class="muted">${d.state === 'queued' ? 'wartet' : STAGES[stage]}</span>`}</span>
    <div class="stages" aria-label=${'Stufe ' + (stage + 1) + ' von ' + STAGES.length}>${STAGES.map((s, i) => html`<span key=${s} title=${s} class=${d.state === 'failed' && i === stage ? 'fail' : i < stage ? 'done' : i === stage && d.state === 'processing' ? 'run' : ''}></span>`)}</div></div>`;
}

export function NotFound({
  crumbs = [{ t: 'Nicht gefunden' }],
  title = 'Diese Seite gibt es nicht',
  text = 'Die Adresse ist falsch geschrieben oder die Seite wurde verschoben.',
  back = 'overview',
  backLabel = 'Zur Übersicht',
}) {
  return html`<${Fragment}><${Topbar} crumbs=${crumbs} /><div class="content"><div class="empty" role="alert"><div class="ico"><${Icon} n="map-pin-off" s=${22} /></div><h3>${title}</h3><p>${text}</p><a class="btn primary" href=${BASE + back}>${backLabel}</a></div></div></${Fragment}>`;
}
