// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Document library and its inspector. */
import { Fragment, useEffect, useMemo, useState } from 'react';

import { Topbar } from '../components/shell.js';
import { Badge, ValState, fmtVal } from '../components/ui.js';
import { downloadCsv } from '../lib-csv.js';
import { fmtDate, fmtMoney } from '../lib/format.js';
import { useGrowing } from '../lib/growing.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { usePersisted } from '../lib/store.js';
import { useApp } from '../state/context.js';
import { STATE } from '../state/fieldTypes.js';
import { FOLDERS, LABELS, SCHEMAS, SMART } from '../state/workspace.js';

/* ---------- document library ---------- */
const COLS = [
  ['title', 'Titel'],
  ['from', 'Absender'],
  ['schema', 'Schema'],
  ['labels', 'Labels'],
  ['date', 'Datum'],
  ['state', 'Status'],
  ['total', 'Betrag'],
];

function folderMatch(d, fid) {
  if (fid === 'all') return true;
  if (fid === 's-due') return d.fields.some((x) => x.key === 'due' && x.value);
  if (fid === 's-chf') return d.fields.some((x) => x.cur === 'CHF');
  if (fid === 'processing') return ['processing', 'queued'].includes(d.state);
  return d.folder === fid || d.folder.startsWith(fid + '-');
}

function exportDocs(list) {
  downloadCsv(
    'dokumente.csv',
    ['Titel', 'Datei', 'Absender', 'Schema', 'Labels', 'Datum', 'Status', 'Betrag', 'Währung'],
    list.map((d) => [
      d.title,
      d.file,
      d.from,
      SCHEMAS.find((x) => x.id === d.schema)?.name ?? '',
      d.labels.join(', '),
      d.date,
      STATE[d.state]?.label ?? d.state,
      d.total?.v ?? '',
      d.total?.cur ?? '',
    ])
  );
}

export function Library({ sub }) {
  const { S, A } = useApp();
  const [folder, setFolder] = usePersisted('lib.folder', 'all');
  const [view, setView] = usePersisted('lib.view', 'list');
  const [tree, setTree] = usePersisted('lib.tree', true);
  const [cols, setCols] = usePersisted('lib.cols', [
    'title',
    'from',
    'schema',
    'date',
    'state',
    'total',
  ]);
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState([]);
  const [sort, setSort] = useState(['date', -1]);
  const [sel, setSel] = useState([]);
  const [focus, setFocus] = useState(null);
  const [colMenu, setColMenu] = useState(false);
  const [drop, setDrop] = useState(false);
  const [addFilter, setAddFilter] = useState(false);
  useEffect(() => {
    if (sub === 'processing') setFolder('processing');
  }, [sub]);
  const docs = useMemo(() => {
    let r = S.docs.filter((d) => folderMatch(d, folder));
    if (q) r = r.filter((d) => (d.title + d.from + d.file).toLowerCase().includes(q.toLowerCase()));
    for (const fl of filters) r = r.filter(fl.test);
    const [k, dir] = sort;
    const v = (d) =>
      k === 'total'
        ? (d.fields.find((x) => x.key === 'total' || x.key === 'amount')?.value ?? -1)
        : String(d[k] ?? '');
    return [...r].sort((a, b) => (v(a) > v(b) ? 1 : v(a) < v(b) ? -1 : 0) * dir);
  }, [S.docs, folder, q, filters, sort]);
  const [shown, onScroll] = useGrowing(
    docs.length,
    [folder, q, view, sort, filters.map((x) => x.id)].join('|')
  );
  const focused = S.docs.find((d) => d.id === focus);
  const month = new Date().toISOString().slice(0, 7);
  const FILTERS = [
    { id: 'st-review', l: 'Status: Prüfung nötig', test: (d) => d.state === 'review' },
    { id: 'st-failed', l: 'Status: Fehlgeschlagen', test: (d) => d.state === 'failed' },
    { id: 'no-schema', l: 'Ohne Schema', test: (d) => !d.schema },
    ...S.schemas
      .filter((x) => x.active)
      .map((x) => ({ id: 'sch-' + x.id, l: 'Schema: ' + x.name, test: (d) => d.schema === x.id })),
    ...LABELS.map((n) => ({ id: 'lbl-' + n, l: 'Label: ' + n, test: (d) => d.labels.includes(n) })),
    {
      id: 'amt',
      l: 'Betrag > 1.000',
      test: (d) => (d.fields.find((x) => x.cur)?.value ?? 0) > 1000,
    },
    { id: 'date', l: 'Datum: dieser Monat', test: (d) => d.date.startsWith(month) },
  ];
  const [newFolder, setNewFolder] = useState(null);
  const toggleSel = (id) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const allOn = docs.length > 0 && docs.every((d) => sel.includes(d.id));
  const cell = (d, k) => {
    if (k === 'title')
      return html`<a href=${BASE + 'doc/' + d.id} style=${{ color: 'var(--text)', fontWeight: 550, textDecoration: 'none' }} onClick=${(e) => e.stopPropagation()}>${d.title}</a>`;
    if (k === 'schema')
      return d.schema
        ? (SCHEMAS.find((s) => s.id === d.schema)?.name ?? '—')
        : html`<span class="muted">—</span>`;
    if (k === 'labels')
      return d.labels.map(
        (l) => html`<span key=${l} class="chip" style=${{ marginRight: 4 }}>${l}</span>`
      );
    if (k === 'date') return html`<span class="num">${fmtDate(d.date)}</span>`;
    if (k === 'state') return html`<${Badge} state=${d.state} />`;
    if (k === 'total') {
      const fl = d.fields.find((x) => x.cur);
      return fl
        ? html`<span class="num">${fmtMoney(fl.value, fl.cur)}</span>`
        : html`<span class="muted">—</span>`;
    }
    return d[k];
  };
  const folderName = [
    ...FOLDERS,
    ...FOLDERS.flatMap((x) => x.children || []),
    ...SMART,
    { id: 'processing', name: 'In Verarbeitung' },
  ].find((x) => x.id === folder)?.name;
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Dokumente', href: BASE + 'documents' }, { t: folderName }]} />
  <div class="content" style=${{ overflow: 'hidden' }}><div class="lib">
    ${
      tree
        ? html`<aside class="tree" aria-label="Ordner">
      ${FOLDERS.map(
        (
          fo
        ) => html`<${Fragment} key=${fo.id}><button class=${'node' + (folder === fo.id ? ' on' : '')} onClick=${() => setFolder(fo.id)}><${Icon} n=${fo.icon} s=${15} />${fo.name}<span class="cnt num">${S.docs.filter((d) => folderMatch(d, fo.id)).length}</span></button>
        ${(fo.children || []).map((c) => html`<button key=${c.id} class=${'node' + (folder === c.id ? ' on' : '')} style=${{ paddingLeft: 30 }} onClick=${() => setFolder(c.id)}>${c.name}<span class="cnt num">${S.docs.filter((d) => folderMatch(d, c.id)).length}</span></button>`)}</${Fragment}>`
      )}
      ${
        newFolder === null
          ? html`<button class="node" style=${{ color: 'var(--muted)' }} onClick=${() => setNewFolder('')}><${Icon} n="folder-plus" s=${15} />Neuer Ordner</button>`
          : html`<form style=${{ padding: '2px 6px' }} onSubmit=${async (e) => {
              e.preventDefault();
              const n = newFolder.trim();
              if (n) {
                const id = await A.createFolder(
                  n,
                  folder === 'all' || folder === 'processing' ? null : folder
                );
                if (id) setFolder(id);
              }
              setNewFolder(null);
            }}><input class="input" autoFocus aria-label="Name des neuen Ordners" placeholder="Ordnername, Enter" value=${newFolder} onInput=${(e) => setNewFolder(e.target.value)} onBlur=${() => !newFolder.trim() && setNewFolder(null)} onKeyDown=${(e) => e.key === 'Escape' && setNewFolder(null)} /></form>`
      }
      ${SMART.length ? html`<div class="section-t" style=${{ padding: '0 8px' }}>Intelligente Ordner</div>` : null}
      ${SMART.map((s) => html`<button key=${s.id} class=${'node' + (folder === s.id ? ' on' : '')} onClick=${() => setFolder(s.id)}><${Icon} n=${s.icon} s=${15} />${s.name}<span class="cnt num">${S.docs.filter((d) => folderMatch(d, s.id)).length}</span></button>`)}
      <div class="section-t" style=${{ padding: '0 8px' }}>Schnellfilter</div>
      <button class="node" onClick=${() => {
        setFolder('all');
        setFilters([FILTERS[0]]);
      }}><${Icon} n="bookmark" s=${15} />Zu prüfen</button>
      <button class="node" onClick=${() => {
        setFolder('all');
        setFilters([FILTERS[1]]);
      }}><${Icon} n="bookmark" s=${15} />Fehlgeschlagen</button>
    </aside>`
        : html`<span></span>`
    }
    <div class="libmain">
      <div class="cmdbar">
        <button class="icon-btn" aria-pressed=${tree} onClick=${() => setTree(!tree)} aria-label="Ordnerbereich ein/aus" title="Ordnerbereich"><${Icon} n="panel-left" /></button>
        <div style=${{ position: 'relative', width: 260 }}><input class="input" style=${{ paddingLeft: 28 }} placeholder=${'In „' + folderName + '“ suchen'} value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="In diesem Ordner suchen" /><span style=${{ position: 'absolute', left: 8, top: 6, color: 'var(--muted)' }}><${Icon} n="search" s=${15} /></span></div>
        <div style=${{ position: 'relative' }}><button class="btn" aria-expanded=${addFilter} onClick=${() => setAddFilter(!addFilter)}><${Icon} n="list-filter" />Filter</button>
          ${
            addFilter &&
            html`<div class="menu" style=${{ top: 32, left: 0 }}>${FILTERS.filter(
              (x) => !filters.find((y) => y.id === x.id)
            ).map(
              (x) =>
                html`<button key=${x.id} onClick=${() => {
                  setFilters([...filters, x]);
                  setAddFilter(false);
                }}>${x.l}</button>`
            )}</div>`
          }</div>
        <select class="input" style=${{ width: 150 }} value=${sort.join(':')} onChange=${(e) => {
          const [k, d] = e.target.value.split(':');
          setSort([k, Number(d)]);
        }} aria-label="Sortierung">
          <option value="date:-1">Neueste zuerst</option><option value="date:1">Älteste zuerst</option><option value="title:1">Titel A–Z</option><option value="total:-1">Betrag absteigend</option></select>
        <span class="grow"></span>
        <span class="muted num">${docs.length} ${docs.length === 1 ? 'Dokument' : 'Dokumente'}</span>
        <div style=${{ position: 'relative' }}><button class="btn" aria-expanded=${colMenu} onClick=${() => setColMenu(!colMenu)}><${Icon} n="ellipsis" />Ansicht</button>
          ${
            colMenu &&
            html`<div class="menu" style=${{ right: 0, top: 32, minWidth: 190 }} onMouseLeave=${() => setColMenu(false)}>
            ${[
              ['list', 'list', 'Liste'],
              ['gallery', 'layout-grid', 'Galerie'],
            ].map(
              ([id, ic, l]) =>
                html`<button key=${id} aria-pressed=${(view === 'gallery' ? 'gallery' : 'list') === id} onClick=${() => setView(id)}><${Icon} n=${ic} s=${14} />${l}${(view === 'gallery' ? 'gallery' : 'list') === id ? html`<span style=${{ marginLeft: 'auto', display: 'inline-flex' }}><${Icon} n="check" s=${14} /></span>` : null}</button>`
            )}
            <div class="menu-h">Spalten</div>
            ${COLS.map(([k, l]) => html`<button key=${k} onClick=${() => setCols(cols.includes(k) ? cols.filter((x) => x !== k) : [...cols, k])} disabled=${k === 'title'}><${Icon} n=${cols.includes(k) ? 'square-check' : 'square'} s=${14} />${l}</button>`)}
            <div class="menu-h">Liste</div>
            <button onClick=${() => {
              setColMenu(false);
              exportDocs(docs);
            }}><${Icon} n="download" s=${14} />Als CSV exportieren</button></div>`
          }</div>
      </div>
      ${filters.length ? html`<div class="filterbar">${filters.map((x) => html`<span key=${x.id} class="chip on">${x.l}<button aria-label="Filter entfernen" style=${{ border: 0, background: 'none', color: 'inherit', padding: 0, display: 'inline-flex' }} onClick=${() => setFilters(filters.filter((y) => y !== x))}><${Icon} n="x" s=${12} /></button></span>`)}<button class="btn sm ghost" onClick=${() => setFilters([])}>Zurücksetzen</button></div>` : null}
      ${
        sel.length
          ? html`<div class="batch"><b class="num">${sel.length} ausgewählt</b><select class="input" style=${{ width: 150, height: 28 }} aria-label="Label vergeben" value="" onChange=${async (
              e
            ) => {
              const n = e.target.value;
              if (!n) return;
              for (const id of sel) {
                const d = S.docs.find((x) => x.id === id);
                if (d && !d.labels.includes(n)) await A.setLabels(id, [...d.labels, n]);
              }
              A.toast(`Label „${n}“ vergeben.`);
            }}><option value="">Label vergeben …</option>${LABELS.map((n) => html`<option key=${n} value=${n}>${n}</option>`)}</select><select class="input" style=${{ width: 160, height: 28 }} aria-label="Verschieben" value="" onChange=${async (
              e
            ) => {
              const f = e.target.value;
              if (!f) return;
              await A.moveDocs(sel, f);
              setSel([]);
            }}><option value="">Verschieben nach …</option>${FOLDERS.map((f) => html`<option key=${f.id} value=${f.id}>${f.id === 'all' ? 'Kein Ordner' : f.name}</option>`)}</select><button class="btn sm" onClick=${() => {
              sel.forEach((id) => A.retry(id));
              setSel([]);
            }}><${Icon} n="refresh-cw" s=${14} />Neu analysieren</button><button class="btn sm" onClick=${() => exportDocs(S.docs.filter((d) => sel.includes(d.id)))}><${Icon} n="download" s=${14} />Export</button><button class="btn sm danger" onClick=${() => {
              A.deleteDocs(sel);
              setSel([]);
            }}><${Icon} n="trash-2" s=${14} />Löschen</button><button class="btn sm ghost" style=${{ marginLeft: 'auto' }} onClick=${() => setSel([])}>Auswahl aufheben</button></div>`
          : null
      }
      <div class=${'libbody' + (drop ? ' drop' : '')} onScroll=${onScroll} onDragOver=${(e) => {
        if (![...e.dataTransfer.types].includes('Files')) return;
        e.preventDefault();
        setDrop(true);
      }} onDragLeave=${(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDrop(false);
      }} onDrop=${(e) => {
        const files = [...e.dataTransfer.files];
        if (!files.length) return;
        e.preventDefault();
        setDrop(false);
        A.importFiles(files, folder === 'processing' ? 'all' : folder);
      }}>
        ${
          docs.length === 0
            ? html`<div class="empty"><div class="ico"><${Icon} n=${q || filters.length ? 'search-x' : 'folder-open'} s=${22} /></div>${
                q || filters.length
                  ? html`<h3>Keine Treffer</h3><p>Kein Dokument in „${folderName}“ passt zu Suche und Filtern.</p><button class="btn" onClick=${() => {
                      setQ('');
                      setFilters([]);
                    }}>Suche und Filter zurücksetzen</button>`
                  : S.docs.length
                    ? html`<h3>Dieser Ordner ist leer</h3><p>Ziehen Sie Dateien hierher. Vorhandene Dokumente verschieben Sie so: „Alle Dokumente“ öffnen, Dokumente ankreuzen, „Verschieben nach …“ wählen.</p><span style=${{ display: 'flex', gap: 6 }}><button class="btn primary" onClick=${() => A.setImportOpen(true)}><${Icon} n="upload" />Importieren</button><button class="btn" onClick=${() => setFolder('all')}>Alle Dokumente öffnen</button></span>`
                    : html`<h3>Noch keine Dokumente</h3><p>Ziehen Sie Dateien hierher oder wählen Sie sie aus.</p><button class="btn primary" onClick=${() => A.setImportOpen(true)}><${Icon} n="upload" />Importieren</button>`
              }</div>`
            : view === 'gallery'
              ? html`<div class="gal">${docs.slice(0, shown).map((d) => html`<button key=${d.id} class=${'card' + (sel.includes(d.id) ? ' sel' : '')} onClick=${(e) => (e.ctrlKey || e.metaKey ? toggleSel(d.id) : setFocus(d.id))} onDblClick=${() => nav('doc/' + d.id)}><div class="thumb"><i class="h"></i><i></i><i style=${{ width: '80%' }}></i><i></i><i style=${{ width: '60%' }}></i></div><div style=${{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>${d.title}</div><${Badge} state=${d.state} /></button>`)}</div>`
              : html`<table class="grid"><thead><tr><th style=${{ width: 32 }}><input type="checkbox" class="cb" aria-label="Alle auswählen" checked=${allOn} onChange=${() => setSel(allOn ? [] : docs.map((d) => d.id))} /></th>${COLS.filter(([k]) => cols.includes(k)).map(([k, l]) => html`<th key=${k} class=${k === 'total' ? 'r' : ''}><button style=${{ border: 0, background: 'none', padding: 0, font: 'inherit', color: 'inherit', display: 'inline-flex', gap: 4, alignItems: 'center' }} onClick=${() => setSort([k, sort[0] === k ? -sort[1] : 1])}>${l}${sort[0] === k && html`<${Icon} n=${sort[1] > 0 ? 'arrow-up' : 'arrow-down'} s=${12} />`}</button></th>`)}</tr></thead>
          <tbody>${docs.slice(0, shown).map((d) => html`<tr key=${d.id} class=${sel.includes(d.id) || focus === d.id ? 'sel' : ''} onClick=${() => setFocus(d.id)} onDblClick=${() => nav('doc/' + d.id)} style=${{ cursor: 'default' }}><td onClick=${(e) => e.stopPropagation()}><input type="checkbox" class="cb" aria-label=${'Auswählen: ' + d.title} checked=${sel.includes(d.id)} onChange=${() => toggleSel(d.id)} /></td>${COLS.filter(([k]) => cols.includes(k)).map(([k]) => html`<td key=${k} class=${k === 'total' ? 'r' : ''}>${cell(d, k)}</td>`)}</tr>`)}</tbody></table>`
        }
      </div>
    </div>
    ${focused ? html`<${DocInspector} d=${focused} onClose=${() => setFocus(null)} />` : html`<span></span>`}
  </div></div></${Fragment}>`;
}

function DocInspector({ d, onClose }) {
  return html`<aside class="insp" aria-label="Dokument">
    <div style=${{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}><b style=${{ flex: 1, fontSize: 14 }}>${d.title}</b><button class="icon-btn" onClick=${onClose} aria-label="Schließen"><${Icon} n="x" /></button></div>
    <div class="thumb" style=${{ marginBottom: 12, maxHeight: 220, aspectRatio: 'auto', height: 180 }}><i class="h"></i><i></i><i style=${{ width: '70%' }}></i><i></i><i></i><i style=${{ width: '40%' }}></i></div>
    <div style=${{ display: 'flex', gap: 6, marginBottom: 12 }}><a class="btn primary" href=${BASE + 'doc/' + d.id}><${Icon} n="square-pen" />Öffnen</a><${Badge} state=${d.state} /></div>
    <dl class="kv"><dt>Absender</dt><dd>${d.from}</dd><dt>Schema</dt><dd>${d.schema ? (SCHEMAS.find((s) => s.id === d.schema)?.name ?? '—') : '—'}</dd><dt>Datum</dt><dd>${fmtDate(d.date)}</dd><dt>Datei</dt><dd class="muted" style=${{ overflowWrap: 'anywhere' }}>${d.file}${d.pages ? ` · ${d.pages} S.` : ''} · ${d.size}</dd></dl>
    ${d.fields.length ? html`<div class="section-t">Strukturierte Daten</div><dl class="kv">${d.fields.map((fl) => html`<${Fragment} key=${fl.key}><dt>${fl.label}</dt><dd><${ValState} st=${fl.st} conf=${fl.conf} />${fmtVal(fl)}</dd></${Fragment}>`)}</dl>` : null}
    ${d.note ? html`<div class="reason" style=${{ marginTop: 12 }}><${Icon} n="info" />${d.note}</div>` : null}
  </aside>`;
}
