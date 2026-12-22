// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Inbox of open decisions. */
import { Fragment, useState } from 'react';

import { Topbar } from '../components/shell.js';
import { TONE, TaskRow } from '../components/ui.js';
import { useGrowing } from '../lib/growing.js';
import { Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { useApp } from '../state/context.js';

/* ---------- inbox ---------- */
const KINDS = [
  ['all', 'Alle'],
  ['uncertain', 'Unsichere Werte'],
  ['missing', 'Fehlende Pflichtangaben'],
  ['classify', 'Nicht klassifiziert'],
  ['duplicate', 'Duplikate'],
  ['error', 'Fehler'],
  ['publish', 'Zur Veröffentlichung'],
];

export function Inbox({ sub }) {
  const { S } = useApp();
  const [kind, setKind] = useState(sub || 'all');
  const pub = S.docs
    .filter((d) => d.state === 'ready' && d.schema)
    .map((d) => ({
      id: d.id + ':pub',
      doc: d,
      kind: 'publish',
      title: 'Veröffentlichen',
      detail: `${d.title} · alle Pflichtfelder bestätigt`,
      icon: 'send',
      tone: 'info',
    }));
  const all = [...S.open, ...pub];
  const items = kind === 'all' ? all : all.filter((i) => i.kind === kind);
  const [shown, onScroll] = useGrowing(items.length, kind);
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Eingang' }]} />
  <div class="content" onScroll=${onScroll}><div class="pad">
    <div class="ph"><div><h1>Eingang</h1><p>Alles, was Sie entscheiden müssen. „Werte prüfen“ zeigt Ihnen unsichere und fehlende Werte nacheinander, direkt neben dem Dokument.</p></div>
      <div class="act"><button class="btn primary" disabled=${!S.open.some((i) => i.field)} onClick=${() => nav('review')}><${Icon} n="list-checks" />Werte prüfen</button></div></div>
    <div class="filterbar" style=${{ padding: '0 0 10px', border: 0 }}>${KINDS.map(([id, l]) => {
      const c = id === 'all' ? all.length : all.filter((i) => i.kind === id).length;
      return html`<button key=${id} class=${'chip' + (kind === id ? ' on' : '')} onClick=${() => setKind(id)}>${l} <span class="num">${c}</span></button>`;
    })}</div>
    <section class="panel">${items.length ? items.slice(0, shown).map((it) => html`<${InboxRow} key=${it.id} it=${it} />`) : html`<div class="empty"><div class="ico"><${Icon} n="check-check" s=${22} /></div><h3>Nichts offen</h3><p>In dieser Kategorie wartet keine Entscheidung.</p><button class="btn" onClick=${() => setKind('all')}>Alle Kategorien zeigen</button></div>`}</section>
  </div></div></${Fragment}>`;
}

function InboxRow({ it }) {
  const { A } = useApp();
  if (it.kind === 'publish') {
    const [bg, fg] = TONE.info;
    return html`<div class="task"><div class="ti" style=${{ background: bg, color: fg }}><${Icon} n="send" /></div><div><div class="tt">${it.title}: ${it.doc.title}</div><div class="td">${it.detail}</div></div><span style=${{ display: 'flex', gap: 6 }}><button class="btn sm ghost" onClick=${() => nav('doc/' + it.doc.id)}>Ansehen</button><button class="btn sm" onClick=${() => A.publish(it.doc.id)}>Revision veröffentlichen</button></span></div>`;
  }
  return html`<${TaskRow} it=${it} />`;
}
