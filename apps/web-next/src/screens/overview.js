// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Overview and first-visit welcome. */
import { Fragment } from 'react';

import { Topbar } from '../components/shell.js';
import { Badge, JobRow, TaskRow } from '../components/ui.js';
import { fmtDate, fmtNum } from '../lib/format.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { useApp } from '../state/context.js';

/* ---------- overview ---------- */
export function Overview() {
  const { S, A } = useApp();
  const docs = S.docs;
  const n = (st) => docs.filter((d) => d.state === st).length;
  if (!docs.length) return html`<${Welcome} />`;
  const running = docs.filter((d) => ['processing', 'queued', 'failed'].includes(d.state));
  const recent = [...docs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Übersicht' }]} />
  <div class="content"><div class="pad">
    <div class="ph"><div><h1>${S.open.length === 0 ? (S.loading ? 'Dokumente werden geladen' : 'Alles erledigt') : S.open.length === 1 ? 'Eine Entscheidung offen' : S.open.length + ' Entscheidungen offen'}</h1><p>${docs.filter((d) => d.schema && ['ready', 'published'].includes(d.state)).length} von ${docs.length} Dokumenten sind vollständig erfasst.</p></div>
      <div class="act">${S.open.some((i) => i.field) ? html`<button class="btn" onClick=${() => nav('review')}><${Icon} n="list-checks" />Werte prüfen</button>` : null}<button class="btn primary" onClick=${() => A.setImportOpen(true)}><${Icon} n="upload" />Importieren</button></div></div>
    <div class="stats">
      <button class="stat" onClick=${() => nav('documents')}><div class="v num">${fmtNum(S.stats?.documentsTotal ?? S.docs.length, 0)}</div><div class="l">Dokumente</div></button>
      <button class="stat" onClick=${() => nav('inbox')}><div class="v num" style=${{ color: 'var(--accent-h)' }}>${S.open.length}</div><div class="l">brauchen eine Entscheidung</div></button>
      ${n('processing') + n('queued') ? html`<button class="stat" onClick=${() => nav('documents/processing')}><div class="v num">${n('processing') + n('queued')}</div><div class="l">werden gerade analysiert</div></button>` : null}
      ${n('failed') ? html`<button class="stat" onClick=${() => nav('inbox/error')}><div class="v num" style=${{ color: 'var(--err)' }}>${n('failed')}</div><div class="l">fehlgeschlagen</div></button>` : null}
    </div>
    <div class="ov">
      <section class="panel"><div class="panel-h"><${Icon} n="inbox" />Als Nächstes<span class="r"><a href=${BASE + 'inbox'}>Alle im Eingang</a></span></div>
        ${S.open.length ? S.open.slice(0, 7).map((it) => html`<${TaskRow} key=${it.id} it=${it} />`) : html`<div class="empty" style=${{ padding: 24 }}><p>Es wartet nichts auf Sie. Neue Dokumente erscheinen hier, sobald etwas zu entscheiden ist.</p></div>`}</section>
      <div style=${{ display: 'grid', gap: '14px', alignContent: 'start' }}>
        ${
          running.length
            ? html`<section class="panel"><div class="panel-h"><${Icon} n="loader" />Verarbeitung</div>
          ${running.map((d) => html`<${JobRow} key=${d.id} d=${d} />`)}</section>`
            : null
        }
        <section class="panel"><div class="panel-h"><${Icon} n="history" />Zuletzt</div>
          ${recent.map((d) => html`<a key=${d.id} href=${BASE + 'doc/' + d.id} class="task" style=${{ textDecoration: 'none', color: 'inherit' }}><${Icon} n="file-text" c="var(--muted)" /><div><div class="tt" style=${{ fontWeight: 500 }}>${d.title}</div><div class="td">${d.from} · ${fmtDate(d.date)}</div></div><${Badge} state=${d.state} /></a>`)}</section>
      </div>
    </div>
  </div></div></${Fragment}>`;
}

/* First visit: the three steps that lead to the first usable data. */
function Welcome() {
  const { A } = useApp();
  const steps = [
    [
      'Dokumente importieren',
      'PDF, Fotos, Scans oder Office-Dateien. Docuvate liest den Text und erkennt die Dokumentart.',
      html`<button class="btn primary" onClick=${() => A.setImportOpen(true)}><${Icon} n="upload" />Importieren</button>`,
    ],
    [
      'Vorschläge bestätigen',
      'Was Docuvate nicht sicher weiß, fragt es im Eingang. Alles andere müssen Sie nicht ansehen.',
      null,
    ],
    [
      'Daten nutzen',
      'Beträge, Fristen und Vertragsdaten stehen als Tabelle, Kalender und Export bereit.',
      null,
    ],
  ];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Übersicht' }]} /><div class="content"><div class="pad" style=${{ maxWidth: 720 }}>
    <div class="ph"><div><h1>Willkommen bei Docuvate</h1><p>In drei Schritten vom Dokument zu Ihren Daten.</p></div></div>
    <ol class="steps">${steps.map(([title, text, action], i) => html`<li key=${title}><span class="num" aria-hidden="true">${i + 1}</span><div><b>${title}</b><p>${text}</p>${action}</div></li>`)}</ol>
  </div></div></${Fragment}>`;
}
