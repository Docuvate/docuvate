// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Sidebar, top bar, command palette, import drawer. */
import { Fragment, useEffect, useRef, useState } from 'react';

import { api } from '../api/client.js';
import { initials } from '../api/session.js';
import { loadWebExtension } from '../extensions.js';
import { errorText } from '../i18n.js';
import { fmtNum } from '../lib/format.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { usePersisted } from '../lib/store.js';
import { useApp } from '../state/context.js';
import { FOLDERS } from '../state/workspace.js';

/* ---------- sidebar ---------- */
/* Daily work first; what is set up once is folded away. "Prüfen" is a mode of the inbox, and
 * duplicates only show up while there are any. */
const NAV = [
  {
    id: 'work',
    items: [
      ['overview', 'Übersicht', 'layout-dashboard'],
      ['inbox', 'Eingang', 'inbox', 'open'],
      ['documents', 'Dokumente', 'files'],
      ['deadlines', 'Fristen', 'calendar-clock'],
      ['data', 'Datenansichten', 'table-2'],
      ['duplicates', 'Duplikate', 'copy', 'dup'],
    ],
  },
  {
    id: 'setup',
    h: 'Einrichten',
    icon: 'sliders-horizontal',
    items: [
      ['schemas', 'Schemas', 'blocks'],
      ['labels', 'Labels', 'tags'],
      ['marketplace', 'Marktplatz', 'store'],
      ['connectors', 'Konnektoren', 'plug'],
    ],
  },
  { id: 'system', items: [['settings', 'Einstellungen', 'settings']] },
];

const NAV_OF = { doc: 'documents', schema: 'schemas', review: 'inbox' };

export function Sidebar() {
  const { S, A, route } = useApp();
  const counts = { open: S.open.length, dup: S.dupSets.length };
  const active = NAV_OF[route[0]] ?? route[0];
  const [setupOpen, setSetupOpen] = usePersisted('nav.setup', false);
  const [wsOpen, setWsOpen] = useState(false);
  const [wsLabel, setWsLabel] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    api('/admin/access')
      .then((a) => setIsAdmin(!!a.isAdministrator))
      .catch(() => {});
  }, []);
  const groups = isAdmin
    ? NAV.map((g) =>
        g.id === 'system' ? { ...g, items: [...g.items, ['admin', 'Administration', 'shield']] } : g
      )
    : NAV;
  useEffect(() => {
    loadWebExtension()
      .then((m) => (m?.workspaceLabel ? m.workspaceLabel({ api, user: S.user, errorText }) : null))
      .then(setWsLabel)
      .catch(() => {});
  }, []);
  return html`<aside class=${'side' + (S.collapsed ? ' collapsed' : '')} aria-label="Hauptnavigation">
    <div class="ws" style=${{ position: 'relative' }}>
      <img class="logo logo-img" src=${BASE + 'favicon.svg'} alt="" aria-hidden="true" />
      <button class="ws-btn" aria-expanded=${wsOpen} onClick=${() => setWsOpen(!wsOpen)}><span><div class="ws-name">${wsLabel || S.user?.name || 'Docuvate'}</div><div class="ws-sub">${S.docs.length} ${S.docs.length === 1 ? 'Dokument' : 'Dokumente'}</div></span><${Icon} n="chevrons-up-down" s=${14} /></button>
      ${
        wsOpen &&
        html`<div class="menu" style=${{ top: '44px', left: '8px', right: '8px' }} onMouseLeave=${() => setWsOpen(false)}>
        <button onClick=${() => {
          setWsOpen(false);
          nav('settings');
        }}><${Icon} n="user" s=${14} />Konto und Sicherheit</button>
        <button onClick=${() => {
          setWsOpen(false);
          A.signOut();
        }}><${Icon} n="log-out" s=${14} />Abmelden</button></div>`
      }
    </div>
    <div class="side-import"><button class="btn primary" style=${{ width: '100%', justifyContent: 'center' }} onClick=${() => A.setImportOpen(true)} title="Importieren (I)"><${Icon} n="upload" s=${15} /><span class="lbl">Importieren</span></button></div>
    <nav class="nav">
      ${groups.map((g) => {
        const inside = g.items.some(([id]) => id === active);
        const shown = !g.h || setupOpen || inside;
        return html`<${Fragment} key=${g.id}>
        ${g.h ? html`<button class="nav-fold" aria-expanded=${shown} disabled=${inside} title=${S.collapsed ? g.h : undefined} onClick=${() => setSetupOpen(!setupOpen)}><${Icon} n=${g.icon} /><span class="lbl">${g.h}</span><${Icon} n=${shown ? 'chevron-down' : 'chevron-right'} s=${14} /></button>` : null}
        ${shown ? g.items.filter(([id]) => id !== 'duplicates' || counts.dup || active === id).map(([id, label, ic, c]) => html`<a key=${id} href=${BASE + id} class=${[active === id ? 'on' : '', g.h ? 'sub' : ''].join(' ').trim()} title=${S.collapsed ? label : undefined}><${Icon} n=${ic} /><span class="lbl">${label}</span>${c && counts[c] ? html`<span class="cnt num">${counts[c]}</span>` : null}</a>`) : null}</${Fragment}>`;
      })}
    </nav>
    <div class="side-foot">
      <button class="icon-btn" onClick=${() => A.setCollapsed(!S.collapsed)} aria-label=${S.collapsed ? 'Seitenleiste ausklappen' : 'Seitenleiste einklappen'} title="Seitenleiste ( [ )"><${Icon} n=${S.collapsed ? 'panel-left-open' : 'panel-left-close'} /></button>
      <button class="icon-btn" onClick=${() => A.setTheme(S.theme === 'dark' ? 'light' : 'dark')} aria-label="Hell/Dunkel wechseln" title="Hell/Dunkel"><${Icon} n=${S.theme === 'dark' ? 'sun' : 'moon'} /></button>
    </div>
  </aside>`;
}

export function Topbar({ crumbs }) {
  const { S, A } = useApp();
  const [actOpen, setActOpen] = useState(false);
  const [accOpen, setAccOpen] = useState(false);
  return html`<header class="top">
    <button class="icon-btn mobile-only" aria-label="Navigation öffnen" onClick=${() => A.setCollapsed(false)}><${Icon} n="menu" /></button>
    <nav class="crumbs" aria-label="Pfad">${crumbs.map((c, i) => html`<${Fragment} key=${i}>${i > 0 && html`<span class="sep">/</span>`}${c.href ? html`<a href=${c.href}>${c.t}</a>` : html`<span>${c.t}</span>`}</${Fragment}>`)}</nav>
    ${
      S.loading
        ? html`<span class="muted num load-more" role="status">${S.loading.failed ? 'Nicht alle Dokumente geladen' : `Lädt Dokumente: ${fmtNum(S.loading.loaded, 0)} von ${fmtNum(S.loading.total, 0)}`}${S.loading.failed ? html` <button class="btn sm" onClick=${A.resumeLoading}>Weiter laden</button>` : null}</span>`
        : null
    }
    <button class="search-trigger" onClick=${() => A.setPalette(true)}><${Icon} n="search" s=${15} /><span>Suchen, springen …</span><kbd>Ctrl K</kbd></button>
    <div style=${{ position: 'relative' }}>
      <button class="icon-btn" aria-label="Aktivität" aria-expanded=${actOpen} onClick=${() => setActOpen(!actOpen)}><${Icon} n="bell" />${S.jobs.some((j) => j.state === 'failed') && html`<span class="dot"></span>`}</button>
      ${
        actOpen &&
        html`<div class="menu" style=${{ right: 0, top: '36px', width: '320px', padding: 0 }}>
        <div class="panel-h">Aktivität</div>
        ${S.jobs.map((j) => html`<div key=${j.id} class="job"><span>${j.title}</span><span class="muted">${j.when}</span></div>`)}</div>`
      }
    </div>
    <div style=${{ position: 'relative' }}>
      <button class="avatar" style=${{ cursor: 'pointer' }} aria-label=${'Konto: ' + (S.user.name || S.user.email)} aria-expanded=${accOpen} onClick=${() => setAccOpen(!accOpen)}>${initials(S.user.name, S.user.email)}</button>
      ${
        accOpen &&
        html`<div class="menu" style=${{ right: 0, top: '36px', width: '240px' }} onMouseLeave=${() => setAccOpen(false)}>
        <div class="panel-h" style=${{ display: 'grid' }}><b>${S.user.name || S.user.email}</b><span class="muted" style=${{ fontWeight: 400, fontSize: 12 }}>${S.user.email}</span></div>
        <button onClick=${() => {
          setAccOpen(false);
          nav('settings/account');
        }}><${Icon} n="user" s=${14} />Konto und Sicherheit</button>
        <button onClick=${() => {
          setAccOpen(false);
          A.signOut();
        }}><${Icon} n="log-out" s=${14} />Abmelden</button></div>`
      }
    </div>
  </header>`;
}

/* ---------- command palette & search ---------- */
export function Palette() {
  const { S, A } = useApp();
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const [hits, setHits] = useState([]);
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  const ql = q.trim().toLowerCase();
  const cmds = [
    ['Importieren', 'upload', () => A.setImportOpen(true)],
    ['Werte prüfen', 'list-checks', () => nav('review')],
    ['Neues Schema', 'blocks', () => nav('schemas/new')],
    ['Datenansichten', 'table-2', () => nav('data')],
    ['Thema wechseln', 'sun-moon', () => A.setTheme(S.theme === 'dark' ? 'light' : 'dark')],
    ['Einstellungen', 'settings', () => nav('settings')],
  ];
  // Documents, values and labels come from the hybrid search of the API (full text, fields, semantics).
  useEffect(() => {
    if (ql.length < 2) {
      setHits([]);
      return undefined;
    }
    let alive = true;
    const t = setTimeout(() => {
      api(`/search?q=${encodeURIComponent(q.trim())}&limit=8`)
        .then((r) => alive && setHits(r.groups ?? []))
        .catch(() => alive && setHits([]));
    }, 180);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [ql]);
  const res = [];
  cmds
    .filter(([t]) => !ql || t.toLowerCase().includes(ql))
    .forEach(([t, ic, run]) => res.push({ t, ic, run, why: 'Befehl' }));
  for (const g of hits)
    for (const h of g.items) {
      if (h.type === 'document')
        res.push({
          t: h.title || h.filename,
          ic: 'file-text',
          run: () => nav('doc/' + h.id),
          why: h.matchedFieldLabel ? html`${h.matchedFieldLabel}: <b>${h.snippet}</b>` : h.snippet,
        });
      else if (h.type === 'label')
        res.push({
          t: h.name,
          ic: 'tag',
          run: () => nav('documents'),
          why: `Label · ${h.documentCount} Dokumente`,
        });
      else if (h.type === 'folder')
        res.push({ t: h.name, ic: 'folder', run: () => nav('documents'), why: h.path });
    }
  const shown = res.slice(0, 12);
  function onKey(e) {
    if (e.key === 'ArrowDown') {
      setI(Math.min(i + 1, shown.length - 1));
      e.preventDefault();
    }
    if (e.key === 'ArrowUp') {
      setI(Math.max(i - 1, 0));
      e.preventDefault();
    }
    if (e.key === 'Enter' && shown[i]) {
      shown[i].run();
      A.setPalette(false);
    }
  }
  return html`<div class="scrim" onMouseDown=${(e) => e.target === e.currentTarget && A.setPalette(false)}><div class="palette" role="dialog" aria-modal="true" aria-label="Suche und Befehle">
    <div class="q"><${Icon} n="search" s=${18} /><input ref=${ref} value=${q} placeholder="Dokumente, Werte, Labels, Befehle" onInput=${(
      e
    ) => {
      setQ(e.target.value);
      setI(0);
    }} onKeyDown=${onKey} aria-label="Suchbegriff" /><kbd class="kbd">Esc</kbd></div>
    <div class="res">${
      shown.length
        ? shown.map(
            (r, k) =>
              html`<button key=${k} class=${'pr' + (k === i ? ' on' : '')} onMouseEnter=${() => setI(k)} onClick=${() => {
                r.run();
                A.setPalette(false);
              }}><${Icon} n=${r.ic} c="var(--muted)" /><span>${r.t}</span><span></span><span class="why">${r.why}</span></button>`
          )
        : html`<div class="empty" style=${{ padding: 18 }}><p>Keine Treffer für „${q}“.</p></div>`
    }</div>
    <div class="status" style=${{ borderTop: '1px solid var(--border-soft)' }}><span class="muted">↑↓ wählen · Enter öffnen</span></div>
  </div></div>`;
}

export function ImportDrawer() {
  const { A } = useApp();
  const [drag, setDrag] = useState(false);
  const [folder, setFolder] = useState('all');
  const [busy, setBusy] = useState(false);
  const flat = (ns, depth = 0) =>
    ns.flatMap((n) => [
      { id: n.id, name: '\u00a0'.repeat(depth * 3) + n.name },
      ...flat(n.children || [], depth + 1),
    ]);
  const run = async (files) => {
    if (!files.length || busy) return;
    setBusy(true);
    await A.importFiles(files, folder);
    setBusy(false);
    A.setImportOpen(false);
  };
  return html`<div class="drawer" role="dialog" aria-label="Importieren"><div class="dh"><${Icon} n="upload" />Importieren<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${() => A.setImportOpen(false)}><${Icon} n="x" /></button></div>
    <div class="db">
      <label class="empty" style=${{ border: '1.5px dashed ' + (drag ? 'var(--accent)' : 'var(--border)'), borderRadius: 8, cursor: busy ? 'progress' : 'pointer' }} onDragOver=${(
        e
      ) => {
        e.preventDefault();
        setDrag(true);
      }} onDragLeave=${() => setDrag(false)} onDrop=${(e) => {
        e.preventDefault();
        setDrag(false);
        run([...e.dataTransfer.files]);
      }}>
        <div class="ico"><${Icon} n=${busy ? 'loader' : 'file-up'} s=${22} /></div><h3>${busy ? 'Wird hochgeladen …' : 'Dateien hierher ziehen'}</h3><p>PDF, Bilder (PNG, JPEG, TIFF), Office · mehrere gleichzeitig</p><span class="btn">Dateien auswählen</span>
        <input type="file" multiple hidden disabled=${busy} onChange=${(e) => run([...e.target.files])} /></label>
      <div class="section-t">Ziel</div>
      <div class="kv"><dt>Ordner</dt><dd><select class="input" value=${folder} onChange=${(e) => setFolder(e.target.value)}>${flat(FOLDERS).map((f) => html`<option key=${f.id} value=${f.id}>${f.id === 'all' ? 'Kein Ordner' : f.name}</option>`)}</select></dd></div>
      <p class="muted" style=${{ fontSize: 12 }}>Labels und Schema schlägt Docuvate nach der Analyse vor. Laufende Quellen richten Sie unter <a href=${BASE + 'connectors'} onClick=${() => A.setImportOpen(false)}>Konnektoren</a> ein.</p>
    </div></div>`;
}
