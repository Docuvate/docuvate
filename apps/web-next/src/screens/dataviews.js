// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Data views over published schema data. */
import { Fragment, useEffect, useState } from 'react';

import * as Api from '../api/actions.js';
import { api } from '../api/client.js';
import { Topbar } from '../components/shell.js';
import { Toggle } from '../components/ui.js';
import { downloadCsv } from '../lib-csv.js';
import { fmtMoney, fmtNum, pct } from '../lib/format.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { useApp } from '../state/context.js';
import { VIEWS } from '../state/workspace.js';

const curOf = (text) => {
  const m = String(text).match(/€|EUR|CHF|USD|\$|£|GBP/);
  return m ? { '€': 'EUR', $: 'USD', '£': 'GBP' }[m[0]] || m[0] : null;
};

export function DataViews({ sub }) {
  const { A } = useApp();
  const vid = VIEWS[sub] ? sub : Object.keys(VIEWS)[0];
  const [layer, setLayer] = useState('current');
  const [data, setData] = useState(null);
  const [onlyConf, setOnlyConf] = useState(false);
  const [group, setGroup] = useState('');
  const [sel, setSel] = useState([]);
  const [revOf, setRevOf] = useState(null);
  const [revs, setRevs] = useState(null);
  const load = () => {
    if (!vid) return;
    setData(null);
    api(`/extraction-schemas/${vid}/data?layer=${layer}`)
      .then(setData)
      .catch((e) => setData({ error: e.message }));
  };
  useEffect(() => {
    setSel([]);
    load();
  }, [vid, layer]);
  useEffect(() => {
    if (!revOf) return;
    setRevs(null);
    api(`/extraction-schemas/${vid}/data/${revOf}/revisions`)
      .then((r) => setRevs(r.items))
      .catch(() => setRevs([]));
  }, [revOf]);
  if (!vid)
    return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Datenansichten' }]} /><div class="content"><div class="empty"><div class="ico"><${Icon} n="table-2" s=${22} /></div><h3>Noch keine Datenansicht</h3><p>Jedes aktive Schema bekommt automatisch eine Datenansicht.</p><a class="btn primary" href=${BASE + 'schemas'}>Schema anlegen</a></div></div></${Fragment}>`;
  const v = VIEWS[vid];
  const cols = data?.columns ?? [];
  const rows = (data?.rows ?? []).filter(
    (r) => !onlyConf || cols.every((c) => !r.values[c.key] || r.values[c.key].confirmed)
  );
  const groupCols = cols.filter((c) => c.fieldType === 'text');
  const groups = group ? [...new Set(rows.map((r) => r.values[group]?.text || '—'))] : [null];
  const moneyCols = cols.filter((c) => c.fieldType === 'currency' || c.fieldType === 'decimal');
  const sums = (list, key) => {
    const m = {};
    for (const r of list) {
      const c = r.values[key];
      if (c?.numeric == null) continue;
      const u = curOf(c.text) || '?';
      m[u] = (m[u] || 0) + c.numeric;
    }
    return (
      Object.entries(m)
        .map(([u, x]) => (u === '?' ? fmtNum(x, 2) : fmtMoney(x, u)))
        .join(' · ') || '—'
    );
  };
  const exportCsv = () =>
    downloadCsv(
      `${v.name}.csv`,
      ['Dokument', ...cols.map((c) => c.label), 'Revision', 'Beleg'],
      rows.map((r) => [
        r.title,
        ...cols.map((c) => r.values[c.key]?.text ?? ''),
        r.publishedRevision ?? '',
        location.origin + BASE + '#doc/' + r.documentId,
      ])
    );
  const publish = async () => {
    const ids = sel.length ? sel : rows.map((r) => r.documentId);
    if (!ids.length) return;
    try {
      await Api.publishRows(vid, ids);
      A.toast(`${ids.length} ${ids.length === 1 ? 'Revision' : 'Revisionen'} veröffentlicht.`);
      setSel([]);
      load();
    } catch (e) {
      A.toast('Nicht veröffentlicht: ' + e.message);
    }
  };
  const cell = (r, c) => {
    const x = r.values[c.key];
    if (!x) return html`<span class="muted">—</span>`;
    return html`<span class=${'num' + (x.confirmed ? '' : x.confidence != null && x.confidence < 0.85 ? ' unsure' : '')} title=${x.confirmed ? 'bestätigt' : x.confidence != null ? 'Konfidenz ' + pct(x.confidence) : ''}>${x.text}${x.confirmed ? html` <${Icon} n="check" s=${11} c="var(--ok)" />` : null}</span>`;
  };
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Datenansichten', href: BASE + 'data' }, { t: v.name }]} />
  <div class="content" style=${{ overflow: 'hidden' }}><div class="lib">
    <aside class="tree" aria-label="Ansichten">${Object.entries(VIEWS).map(([k, x]) => html`<button key=${k} class=${'node' + (k === vid ? ' on' : '')} onClick=${() => nav('data/' + k)}><${Icon} n=${x.icon} s=${15} />${x.name}</button>`)}
      <p class="muted" style=${{ fontSize: 12, padding: '6px 8px' }}>Jedes aktive Schema hat eine Ansicht.</p></aside>
    <div class="libmain">
      <div class="cmdbar">
        <div class="seg" role="group" aria-label="Datenstand">${[
          ['current', 'Aktuell'],
          ['published', 'Veröffentlicht'],
        ].map(
          ([k, l]) =>
            html`<button key=${k} class=${layer === k ? 'on' : ''} onClick=${() => setLayer(k)}>${l}</button>`
        )}</div>
        <label style=${{ display: 'flex', alignItems: 'center', gap: 6 }}><${Toggle} on=${onlyConf} set=${setOnlyConf} label="Nur vollständig bestätigte" /><span>Nur bestätigt</span></label>
        <select class="input" style=${{ width: 180 }} value=${group} onChange=${(e) => setGroup(e.target.value)} aria-label="Gruppieren"><option value="">Nicht gruppiert</option>${groupCols.map((c) => html`<option key=${c.key} value=${c.key}>Nach ${c.label}</option>`)}</select>
        <span class="grow"></span>
        ${data && !data.error ? html`<span class="muted">Schema ${data.schemaName} v${data.schemaVersion}</span>` : null}
        ${layer === 'current' ? html`<button class="btn" onClick=${publish} disabled=${!rows.length}><${Icon} n="send" />${sel.length ? `${sel.length} veröffentlichen` : 'Alle veröffentlichen'}</button>` : null}
        <button class="btn" onClick=${exportCsv} disabled=${!rows.length}><${Icon} n="download" />Export</button>
      </div>
      <div class="libbody">
        ${
          !data
            ? html`<p class="muted" style=${{ padding: 16 }}>Wird geladen …</p>`
            : data.error
              ? html`<div class="reason" style=${{ margin: 16 }}><${Icon} n="triangle-alert" c="var(--err)" /><span>Daten konnten nicht geladen werden: ${data.error}</span></div>`
              : !rows.length
                ? html`<div class="empty"><div class="ico"><${Icon} n="table-2" s=${22} /></div><h3>${layer === 'published' ? 'Noch nichts veröffentlicht' : 'Noch keine Daten'}</h3><p>${layer === 'published' ? 'Veröffentlichte Revisionen sind unveränderlich und erscheinen hier.' : `Dokumente mit dem Schema „${v.name}“ erscheinen hier, sobald sie analysiert sind.`}</p></div>`
                : html`<table class="grid"><thead><tr>${layer === 'current' ? html`<th style=${{ width: 32 }}><input type="checkbox" aria-label="Alle auswählen" checked=${sel.length === rows.length} onChange=${(e) => setSel(e.target.checked ? rows.map((r) => r.documentId) : [])} /></th>` : null}<th>Dokument</th>${cols.map((c) => html`<th key=${c.key} class=${moneyCols.includes(c) ? 'r' : ''}>${c.label}</th>`)}<th>Revision</th></tr></thead>
          <tbody>${groups.map((g) => {
            const list =
              g == null ? rows : rows.filter((r) => (r.values[group]?.text || '—') === g);
            return html`<${Fragment} key=${g ?? 'all'}>${g != null ? html`<tr class="grp-h"><td colSpan=${cols.length + 3}><b>${g}</b> <span class="muted">${list.length}</span></td></tr>` : null}
            ${list.map((r) => html`<tr key=${r.documentId}>${layer === 'current' ? html`<td><input type="checkbox" aria-label=${'Auswählen: ' + r.title} checked=${sel.includes(r.documentId)} onChange=${() => setSel(sel.includes(r.documentId) ? sel.filter((x) => x !== r.documentId) : [...sel, r.documentId])} /></td>` : null}<td><a href=${BASE + 'doc/' + r.documentId}>${r.title}</a></td>${cols.map((c) => html`<td key=${c.key} class=${moneyCols.includes(c) ? 'r' : ''}>${cell(r, c)}</td>`)}<td><button class="btn sm ghost" onClick=${() => setRevOf(r.documentId)}>${r.publishedRevision ? 'v' + r.publishedRevision : '—'}${r.changedSincePublished ? html` <span class="badge b-warn">geändert</span>` : null}</button></td></tr>`)}
            ${moneyCols.length ? html`<tr class="sum"><td colSpan=${layer === 'current' ? 2 : 1}><span class="muted">Summe${g != null ? ' ' + g : ''}</span></td>${cols.map((c) => html`<td key=${c.key} class="r num">${moneyCols.includes(c) ? sums(list, c.key) : ''}</td>`)}<td></td></tr>` : null}</${Fragment}>`;
          })}</tbody></table>`
        }
      </div>
    </div>
  </div></div>
  ${
    revOf &&
    html`<div class="drawer" role="dialog" aria-label="Revisionen"><div class="dh"><${Icon} n="git-commit-horizontal" />Revisionen<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${() => setRevOf(null)}><${Icon} n="x" /></button></div>
    <div class="db">${!revs ? html`<p class="muted">Wird geladen …</p>` : !revs.length ? html`<p class="muted">Noch keine veröffentlichte Revision. Veröffentlichen ist ein bewusster Schritt; danach ist die Revision unveränderlich.</p>` : revs.map((x) => html`<div key=${x.revision} class="task" style=${{ padding: '8px 0' }}><div><div class="tt">Revision ${x.revision} · Schema v${x.schemaVersion}</div><div class="td">${x.publishedAt ? new Date(x.publishedAt).toLocaleString('de-DE') : ''}</div></div></div>`)}</div></div>`
  }
  </${Fragment}>`;
}
