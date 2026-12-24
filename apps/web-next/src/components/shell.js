// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Sidebar, top bar, search and import. */
import { Fragment, useEffect, useRef, useState } from 'react';

import { api } from '../api/client.js';
import { initials } from '../api/session.js';
import { loadWebExtension } from '../extensions.js';
import { errorText } from '../i18n.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { usePersisted } from '../lib/store.js';
import { useFileDrop } from '../lib/useFileDrop.js';
import { plural } from '../lib/values.js';
import { useApp } from '../state/context.js';
import { useExtension } from '../state/extension.js';
import { STAGES } from '../state/fieldTypes.js';
import { documentsPath, folderPath, folderTree, isBusy } from '../state/model.js';
import { Btn, Dialog, IconBtn, Menu } from './kit.js';

const STRUCTURE = [
  ['schemas', 'Schemas', 'blocks'],
  ['labels', 'Labels', 'tags'],
  ['connectors', 'Konnektoren', 'plug'],
  ['marketplace', 'Marktplatz', 'store'],
];
/** The menu stays short however many automations or agents there are. */
const MAX_SUB = 7;
const AREA_OF = {
  doc: 'documents',
  folders: 'documents',
  data: 'documents',
  deadlines: 'documents',
  schema: 'schemas',
  automation: 'automations',
  agent: 'agents',
};

const NavLink = ({ to, icon, on, n, sub, off, children }) =>
  html`<a
    class=${'nav' + (sub ? ' sub' : '') + (off ? ' off' : '')}
    href=${BASE + to}
    aria-current=${on ? 'page' : undefined}
    ><${Icon} n=${icon} s=${sub ? 16 : 18} /><span>${children}</span
    >${off ? html`<b>Aus</b>` : n ? html`<b class="num">${n}</b>` : null}</a
  >`;

export function Sidebar() {
  const { S, A, route } = useApp();
  const [area, arg] = [AREA_OF[route[0]] ?? route[0], route[1]];
  const section = ['automations', 'agents'].includes(area)
    ? area
    : STRUCTURE.some(([id]) => id === area)
      ? 'structure'
      : null;
  const [fold, setFold] = usePersisted('nav.open', 'automations');
  const [label, setLabel] = useState(null);
  // One section is open at a time; the one you are in opens by itself.
  useEffect(() => {
    if (section) setFold(section);
  }, [section]);
  useEffect(() => {
    if (S.openSection) setFold(S.openSection);
  }, [S.openSection]);
  useEffect(() => {
    loadWebExtension()
      .then((m) => (m?.workspaceLabel ? m.workspaceLabel({ api, user: S.user, errorText }) : null))
      .then(setLabel)
      .catch(() => {});
  }, []);
  const waiting = (id) => S.serverTasks.filter((t) => t.sourceId === id).length;
  const sumOf = (kind) => S.serverTasks.filter((t) => t.kind === kind).length;
  const Fold = (id, icon, title, n) =>
    html`<button
      type="button"
      class=${'nav fold-n' + (section === id && fold !== id ? ' in' : '')}
      aria-expanded=${fold === id}
      onClick=${() => setFold(fold === id ? null : id)}
    >
      <${Icon} n=${icon} s=${18} /><span>${title}</span
      >${fold !== id && n ? html`<b class="num">${n}</b>` : null}<${Icon}
        n=${fold === id ? 'chevron-down' : 'chevron-right'}
      />
    </button>`;
  const List = (items, one, all, title, icon) =>
    html`${items
      .slice(0, MAX_SUB)
      .map(
        (x) =>
          html`<${NavLink} key=${x.id} to=${one + '/' + x.id} sub icon=${x.icon || icon} on=${route[0] === one && arg === x.id} n=${waiting(x.id)} off=${!x.enabled}>${x.name}</${NavLink}>`
      )}<${NavLink} to=${all} sub icon="list" on=${route[0] === all}>${items.length > MAX_SUB ? `Alle ${items.length} zeigen` : title}</${NavLink}>`;
  return html`<${Fragment}>${S.navOpen ? html`<div class="nav-scrim" onClick=${() => A.setNavOpen(false)}></div>` : null}
  <aside class=${'side ui' + (S.navOpen ? ' open' : '')} aria-label="Hauptnavigation">
    <a class="brand" href=${BASE + 'overview'}><img src=${BASE + 'favicon.svg'} alt="" width="24" height="24" />Docuvate</a>
    <div class="trig ws"><span class="tile">${(label || S.user.name || 'D')[0]}</span><span class="ws-n"><b>${label || S.user.name || 'Docuvate'}</b><small>${plural(S.docs.length, 'Dokument', 'Dokumente')}</small></span></div>
    <${Btn} kind="primary" icon="upload" data-tour="import" onClick=${() => A.setImportOpen(true)}>Importieren</${Btn}>
    <nav class="side-s">
      <${NavLink} to="overview" icon="layout-dashboard" on=${area === 'overview'}>Übersicht</${NavLink}>
      <${NavLink} to=${documentsPath(S.settings)} icon="files" on=${area === 'documents'} n=${S.docs.length}>Dokumente</${NavLink}>
      <${NavLink} to="tasks" icon="circle-help" on=${area === 'tasks'} n=${S.open.length}>Aufgaben</${NavLink}>
      <hr />
      ${Fold('automations', 'workflow', 'Automationen', sumOf('automation'))}
      ${fold === 'automations' ? html`<div data-tour="autos">${List(S.automations, 'automation', 'automations', 'Alle Automationen', 'workflow')}</div>` : null}
      ${Fold('agents', 'sparkles', 'Agenten', sumOf('agent'))}
      ${fold === 'agents' ? html`<div>${List(S.agents, 'agent', 'agents', 'Alle Agenten', 'sparkles')}</div>` : null}
      ${Fold('structure', 'layers', 'Struktur', 0)}
      ${fold === 'structure' ? html`<div>${STRUCTURE.map(([id, l, ic]) => html`<${NavLink} key=${id} to=${id} sub icon=${ic} on=${area === id}>${l}</${NavLink}>`)}</div>` : null}
    </nav>
    <div class="side-f">
      <${NavLink} to="settings" icon="settings" on=${area === 'settings'}>Einstellungen</${NavLink}>
      ${S.isAdmin ? html`<${NavLink} to="admin" icon="shield" on=${area === 'admin'}>Administration</${NavLink}>` : null}
    </div></aside></${Fragment}>`;
}

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

export function Topbar({ crumbs }) {
  const { S, A } = useApp();
  const busy = S.docs.filter((d) => isBusy(d) || d.state === 'failed');
  const failed = busy.some((d) => d.state === 'failed');
  return html`<header class="top ui">
    <${IconBtn} n="menu" label="Menü öffnen" class="only-s" data-tour="menu" onClick=${() => A.setNavOpen(true)} />
    <nav class="crumbs" aria-label="Pfad">${crumbs.map((c, i) => html`<${Fragment} key=${i}>${i ? html`<i>/</i>` : null}${c.href ? html`<a href=${c.href}>${c.t}</a>` : html`<span aria-current=${i === crumbs.length - 1 ? 'page' : undefined}>${c.t}</span>`}</${Fragment}>`)}</nav>
    <button type="button" class="find" data-tour="find" aria-label="Suchen" onClick=${() => A.setPalette(true)}><${Icon} n="search" /><span>Suchen, springen …</span><kbd>${isMac ? '⌘' : 'Strg'} K</kbd></button>
    <${Menu} label=${busy.length ? `Aktivität, ${plural(busy.length, 'Eintrag', 'Einträge')}` : 'Aktivität'} icon="bell" width=${320} tcls=${failed ? 'alert' : ''} items=${busy.slice(0, 20).map((d) => ({ k: d.title, t: html`<b>${d.title}</b><small>${d.state === 'failed' ? d.note || 'Konnte nicht gelesen werden' : d.state === 'processing' ? STAGES[d.stage ?? 2] + ' …' : 'Wartet auf die Analyse'}</small>`, icon: d.state === 'failed' ? 'triangle-alert' : 'loader', run: () => nav('doc/' + d.id) }))}>${busy.length ? null : html`<p class="pop-p">Alles gelesen. Hier sehen Sie, was gerade verarbeitet wird.</p>`}</${Menu}>
    <${Menu} label=${'Konto: ' + (S.user.name || S.user.email)} tcls="avatar" width=${240} trigger=${html`<span class="av">${initials(S.user.name, S.user.email)}</span>`} items=${[
      { t: 'Konto und Sicherheit', icon: 'user', run: () => nav('settings/account') },
      { t: 'Abmelden', icon: 'log-out', run: A.signOut },
    ]}><div class="pop-h"><b>${S.user.name || S.user.email}</b><small>${S.user.email}</small></div></${Menu}>
  </header>`;
}

/* ---------- search and commands ---------- */
export function Palette() {
  const { S, A } = useApp();
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const [hits, setHits] = useState([]);
  const [extension, ctx] = useExtension();
  const box = useRef(null);
  const close = () => A.setPalette(false);
  const t = q.trim().toLowerCase();
  const commands = [
    ['Importieren', 'upload', () => A.setImportOpen(true)],
    ['Aufgaben erledigen', 'list-checks', () => nav('tasks')],
    ['Neue Automation', 'workflow', () => nav('automations/new')],
    ['Neues Schema', 'blocks', () => nav('schemas/new')],
    ['Ordner', 'columns-3', () => nav('folders')],
    ['Daten', 'table-2', () => nav('data')],
    ['Kalender', 'calendar-days', () => nav('deadlines')],
    ['Agenten', 'sparkles', () => nav('agents')],
    ['Thema wechseln', 'sun-moon', () => A.setTheme(S.dark ? 'light' : 'dark')],
    ['Einstellungen', 'settings', () => nav('settings')],
    ['Konto', 'user', () => nav('settings/account')],
    ...(extension?.helpActions ?? []).map((x) => [x.label, x.icon, () => x.run(ctx)]),
  ];
  // Documents, values and labels come from the hybrid search of the API (full text, fields, semantics).
  useEffect(() => {
    if (t.length < 2) {
      setHits([]);
      return undefined;
    }
    let alive = true;
    const timer = setTimeout(() => {
      api(`/search?q=${encodeURIComponent(q.trim())}&limit=8`)
        .then((r) => alive && setHits(r.groups ?? []))
        .catch(() => alive && setHits([]));
    }, 180);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [t]);
  const results = commands
    .filter(([name]) => !t || name.toLowerCase().includes(t))
    .map(([name, icon, run]) => ({ t: name, icon, run, why: 'Befehl' }));
  for (const h of hits.flatMap((g) => g.items)) {
    if (h.type === 'document')
      results.push({
        t: S.docs.find((d) => d.id === h.id)?.title ?? h.title ?? h.filename,
        icon: 'file-text',
        run: () => nav('doc/' + h.id),
        why: h.matchedFieldLabel ? html`${h.matchedFieldLabel}: <b>${h.snippet}</b>` : h.snippet,
      });
    else if (h.type === 'label')
      results.push({
        t: h.name,
        icon: 'tag',
        run: () => nav('documents/label/' + h.id),
        why: `Label · ${plural(h.documentCount, 'Dokument', 'Dokumente')}`,
      });
    else if (h.type === 'folder')
      results.push({
        t: h.name,
        icon: 'folder',
        run: () => nav('folders/' + h.id),
        why: folderPath(S, h.id) || h.path,
      });
  }
  const shown = results.slice(0, 15);
  const run = (r) => {
    close();
    r.run();
  };
  const key = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = Math.max(0, Math.min(shown.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
      setI(n);
      box.current.children[n]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && shown[i]) {
      e.preventDefault();
      run(shown[i]);
    }
  };
  return html`<${Dialog} bare title="Suche und Befehle" onClose=${close}>
    <div class="pal-q"><${Icon} n="search" s=${18} /><input type="text" autoFocus aria-label="Suchbegriff" placeholder="Dokumente, Werte, Labels, Befehle" value=${q} onChange=${(
      e
    ) => {
      setQ(e.target.value);
      setI(0);
    }} onKeyDown=${key} /><button type="button" class="esc" aria-label="Suche schließen" onClick=${close}><kbd>Esc</kbd></button></div>
    <div class="pal-r" ref=${box}>${shown.map(
      (r, k) =>
        html`<button
          type="button"
          key=${k}
          class=${k === i ? 'on' : ''}
          onMouseMove=${() => i !== k && setI(k)}
          onClick=${() => run(r)}
        >
          <${Icon} n=${r.icon} /><span><span>${r.t}</span><small>${r.why}</small></span>
        </button>`
    )}</div>
    ${shown.length ? null : html`<p class="soft pal-0">Keine Treffer für „${q}“.</p>`}
    <div class="pal-f">↑↓ wählen · Enter öffnen</div></${Dialog}>`;
}

/* ---------- import ---------- */
/** The folder on screen, if there is one: that is where new files go. */
const openFolder = (S) => {
  const id = S.route[0] === 'folders' ? S.route[1] : S.route[1] === 'folder' ? S.route[2] : null;
  return S.folders.some((f) => f.id === id) ? id : null;
};

/** Files dropped anywhere on the window are imported right away; problems open the import. */
export function WindowDrop() {
  const { S, A } = useApp();
  const folder = openFolder(S);
  const over = useFileDrop(
    S.importOpen
      ? null
      : async (files) => {
          A.toast(
            files.length === 1
              ? 'Wird hochgeladen …'
              : `${files.length} Dateien werden hochgeladen …`
          );
          const failed = await A.importFiles(files, folder ?? 'all');
          if (failed.length) A.setImportOpen({ failed });
        }
  );
  return over
    ? html`<div class="dropw" aria-hidden="true"><div><${Icon} n="file-up" s=${32} /><b>Zum Importieren loslassen</b><span>${folder ? `Ablage in „${folderPath(S, folder)}“` : 'PDF, Bilder, Office und E-Mail'}</span></div></div>`
    : null;
}

export function ImportDrawer() {
  const { S, A } = useApp();
  const [folder, setFolder] = useState(openFolder(S) ?? '');
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState(S.importOpen.failed ?? []);
  const pick = useRef(null);
  const close = () => A.setImportOpen(false);
  const run = async (files) => {
    if (!files.length || busy) return;
    setBusy(true);
    const failed = await A.importFiles(files, folder || 'all');
    setBusy(false);
    setBad(failed);
    if (!failed.length) close();
  };
  const drag = useFileDrop(run);
  return html`<${Dialog} drawer title="Importieren" onClose=${close}>
    <div class=${'dropz' + (drag ? ' on' : '')} aria-busy=${busy}><${Icon} n=${busy ? 'loader' : 'file-up'} s=${28} /><b>${busy ? 'Wird hochgeladen …' : 'Dateien hierher ziehen'}</b><span>PDF, Bilder, Office und E-Mail, mehrere gleichzeitig</span><${Btn} kind="primary" disabled=${busy} onClick=${() => pick.current.click()}>Dateien auswählen</${Btn}><input ref=${pick} type="file" multiple hidden onChange=${(
      e
    ) => {
      const files = [...e.target.files];
      e.target.value = '';
      run(files);
    }} /></div>
    ${
      bad.length
        ? html`<div class="note err-n" role="alert">
            <${Icon} n="triangle-alert" />
            <div><b>Nicht importiert</b>${bad.map((b) => html`<div key=${b}>${b}</div>`)}</div>
          </div>`
        : null
    }
    <label class="field"><span>Ablegen in</span><select value=${folder} onChange=${(e) => setFolder(e.target.value)}><option value="">Kein Ordner</option>${folderTree(S).map((f) => html`<option key=${f.id} value=${f.id}>${'\u00a0'.repeat(f.depth * 3)}${f.name}</option>`)}</select></label>
    <p class="soft">Docuvate liest die Dateien im Hintergrund. Regelmäßig aus Postfach oder Scanner holen? Richten Sie einen <a href=${BASE + 'connectors'} onClick=${close}>Konnektor</a> ein.</p></${Dialog}>`;
}
