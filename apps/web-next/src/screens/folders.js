// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Folders as columns: each column shows what is inside the folder chosen left of it. */
import { Fragment, useEffect, useRef, useState } from 'react';

import { ExtSection, useExtSections } from '../components/extSection.js';
import { Btn, Dialog, Head, IconBtn, InlineName, Menu, Page } from '../components/kit.js';
import { NotFound } from '../components/ui.js';
import { Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { plural, showDate, fieldText } from '../lib/values.js';
import { useApp } from '../state/context.js';
import {
  byName,
  docStatus,
  folderPath,
  isRead,
  can,
  mayAddFolder,
  mayEdit,
  mayFill,
  mayManage,
  schemaOf,
  within,
} from '../state/model.js';
import { DOCS_CRUMB, Views, docIcon, docMenu } from './documents.js';
import { Evidence } from './tasks.js';

const MAX_DEPTH = 5;
const DRAG = 'text/x-docuvate-documents';
const goTo = (f) => nav(f ? 'folders/' + f.id : 'folders');

export function Folders({ id }) {
  const { S, A } = useApp();
  const here = id ? S.folders.find((f) => f.id === id) : null;
  const [docId, setDocId] = useState(null);
  const [edit, setEdit] = useState(null);
  const [search, setSearch] = useState({});
  const [over, setOver] = useState(null);
  const sections = useExtSections('folderSections');
  const [settings, setSettings] = useState(null); // { section, folder } shown in a dialog
  const box = useRef(null);
  useEffect(() => {
    setEdit(null);
  }, [id]);
  useEffect(() => {
    if (box.current) box.current.scrollLeft = box.current.scrollWidth;
  }, [id, docId]);
  if (id && !here)
    return html`<${NotFound}
      crumbs=${[DOCS_CRUMB]}
      title="Diesen Ordner gibt es nicht"
      text="Vielleicht wurde er gelöscht."
      back="folders"
      backLabel="Zu den Ordnern"
    />`;

  const path = [];
  for (let f = here; f; f = S.folders.find((x) => x.id === f.parentId)) path.unshift(f);
  const columns = [null, ...path];
  // Documents outside every folder have the folder id "all".
  const inside = (f) => S.docs.filter((d) => d.folder === (f?.id ?? 'all')).sort(byName);
  const doc = S.docs.find((d) => d.id === docId && d.folder === (here?.id ?? 'all'));
  const open = (f) => {
    setDocId(null);
    goTo(f);
  };
  const askDelete = (f, then) => {
    const ids = within(S, f.id);
    const n = S.docs.filter((d) => ids.includes(d.folder)).length;
    const below = ids.length - 1;
    A.ask(
      `Ordner „${f.name}“ löschen?`,
      `${below ? `Auch ${plural(below, 'Unterordner verschwindet', 'Unterordner verschwinden')}. ` : ''}${n ? `${plural(n, 'Dokument bleibt', 'Dokumente bleiben')} erhalten und ${n === 1 ? 'liegt' : 'liegen'} danach in keinem Ordner.` : 'Der Ordner ist leer.'}`,
      () => {
        then();
        A.deleteFolder(f.id);
      }
    );
  };
  const drop = (target, key) => ({
    ...(can(S, 'documents.edit') && mayFill(S, target) ? dropOn(target, key) : null),
  });
  const dropOn = (target, key) => ({
    onDragOver: (e) => {
      if (![...e.dataTransfer.types].includes(DRAG)) return;
      e.preventDefault();
      e.stopPropagation();
      setOver(key);
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOver(null);
    },
    onDrop: (e) => {
      const dragged = e.dataTransfer.getData(DRAG);
      setOver(null);
      if (!dragged) return;
      e.preventDefault();
      e.stopPropagation();
      if (S.docs.find((d) => d.id === dragged)?.folder !== (target ?? 'all'))
        A.moveDocs([dragged], target);
    },
  });
  /** Arrow keys walk through a column and between columns. */
  const onKey = (e) => {
    const item = e.target.closest('.co-i > button');
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!item || (!step && !['ArrowRight', 'ArrowLeft'].includes(e.key))) return;
    e.preventDefault();
    const column = item.closest('.co');
    const buttons = (c) => [...(c?.querySelectorAll('.co-i > button:first-child') ?? [])];
    if (step) buttons(column)[buttons(column).indexOf(item) + step]?.focus();
    else if (e.key === 'ArrowLeft') {
      const left = column.previousElementSibling;
      (left?.querySelector('[aria-current]') ?? buttons(left)[0])?.focus();
    } else {
      item.click();
      const key = column.dataset.key;
      setTimeout(() => {
        const next = box.current?.querySelector(`[data-key="${key}"]`)?.nextElementSibling;
        buttons(next)[0]?.focus();
      }, 60);
    }
  };

  const column = (f, i) => {
    const key = f?.id ?? 'root';
    const title = f?.name ?? 'Oberste Ebene';
    const needle = (search[key] ?? '').trim().toLowerCase();
    const fits = (x) => !needle || (x.name ?? x.title).toLowerCase().includes(needle);
    const subs = S.folders.filter((x) => (x.parentId ?? null) === (f?.id ?? null)).sort(byName);
    const docs = inside(f);
    const next = columns[i + 1];
    const folderRow = (x) =>
      edit?.id === x.id
        ? html`<${InlineName}
            key=${x.id}
            label="Name des Ordners"
            value=${x.name}
            save=${(v) => A.saveFolder(x.id, v)}
            close=${() => setEdit(null)}
          />`
        : html`<div
            key=${x.id}
            data-row
            data-on=${next === x ? 'true' : undefined}
            class=${'co-i' + (over === x.id ? ' over' : '')}
            ...${drop(x.id, x.id)}
          >
            <button
              type="button"
              aria-current=${next === x ? 'true' : undefined}
              onClick=${() => open(x)}
            >
              <${Icon} n=${S.rights?.folders[x.id]?.restricted ? 'folder-lock' : 'folder'} /><span
                >${x.name}</span
              >
            </button>
            <${Menu}
              row
              tcls="act"
              label=${'Aktionen für ' + x.name}
              items=${[
                mayManage(S, x.id) && {
                  t: 'Umbenennen',
                  icon: 'pencil',
                  run: () => setEdit({ id: x.id }),
                },
                { t: 'Als Liste zeigen', icon: 'list', run: () => nav('documents/folder/' + x.id) },
                ...sections.map((section) => ({
                  t: section.label + ' …',
                  icon: section.icon,
                  run: () => setSettings({ section, folder: x }),
                })),
                mayManage(S, x.id, 'folders.delete') && {
                  t: 'Löschen …',
                  icon: 'trash-2',
                  red: true,
                  run: () => askDelete(x, () => path.includes(x) && open(f)),
                },
              ]}
            /><small class="num"
              >${S.docs.filter((d) => within(S, x.id).includes(d.folder)).length || ''}</small
            ><${Icon} n="chevron-right" s=${14} />
          </div>`;
    const docRow = (d) =>
      html`<div key=${d.id} data-on=${docId === d.id ? 'true' : undefined} class="co-i">
        <button
          type="button"
          draggable=${mayEdit(S, d)}
          aria-current=${docId === d.id ? 'true' : undefined}
          onDragStart=${(e) => {
            e.dataTransfer.setData(DRAG, d.id);
            e.dataTransfer.effectAllowed = 'move';
          }}
          onDoubleClick=${() => nav('doc/' + d.id)}
          onClick=${() => {
            if (next) goTo(f);
            setDocId(d.id);
          }}
        >
          <${Icon} n=${docIcon(d)} /><span>${d.title}</span>
        </button>
      </div>`;
    return html`<section
      key=${key}
      data-key=${key}
      class=${'co' + (over === key ? ' over' : '') + (i === columns.length - 1 ? ' last' : '')}
      aria-label=${title}
      ...${drop(f?.id ?? null, key)}
    >
      <header>
        ${i ? html`<${IconBtn} n="arrow-left" s=${16} class="co-back" label="Eine Ebene zurück" onClick=${() => open(columns[i - 1])} />` : null}
        <h2>${title}</h2>
        ${i < MAX_DEPTH && mayAddFolder(S, f?.id ?? null) ? html`<${IconBtn} n="folder-plus" s=${16} label=${f ? `Neuer Ordner in „${f.name}“` : 'Neuer Ordner'} onClick=${() => setEdit({ parentId: f?.id ?? null })} />` : null}
      </header>
      ${subs.length + docs.length > 10 ? html`<input type="search" aria-label=${`In „${title}“ suchen`} placeholder="Suchen" value=${search[key] ?? ''} onChange=${(e) => setSearch({ ...search, [key]: e.target.value })} />` : null}
      <div class="co-l">
        ${edit && !edit.id && edit.parentId === (f?.id ?? null) ? html`<${InlineName} label="Name des Ordners" save=${(v) => A.saveFolder(null, v, f?.id ?? null)} close=${() => setEdit(null)} />` : null}
        ${subs.filter(fits).map(folderRow)}${docs.filter(fits).slice(0, 300).map(docRow)}
        ${!subs.length && !docs.length && !edit ? html`<p class="soft co-0">${can(S, 'documents.edit') && mayFill(S, f?.id ?? null) ? 'Leer. Ziehen Sie Dokumente hierher.' : 'Leer.'}</p>` : null}${needle && ![...subs, ...docs].some(fits) ? html`<p class="soft co-0">Keine Treffer.</p>` : null}
      </div>
      <footer class="num">
        ${[subs.length && plural(subs.length, 'Ordner', 'Ordner'), plural(docs.length, 'Dokument', 'Dokumente')].filter(Boolean).join(' · ')}
      </footer>
    </section>`;
  };
  return html`<${Page} cls="co-p" crumbs=${[DOCS_CRUMB, { t: 'Ordner' }]}><${Head} title=${here?.name ?? 'Alle Dokumente'} text=${path.length > 1 ? folderPath(S, here.id) : null}><${Views} on="folders" folder=${here?.id} /></${Head}>
    <div class="co-w box0" ref=${box} data-tour="columns" onKeyDown=${onKey}>${columns.map(column)}${doc ? html`<${Preview} d=${doc} close=${() => setDocId(null)} />` : null}</div>
    ${settings ? html`<${FolderSettings} ...${settings} close=${() => setSettings(null)} />` : null}</${Page}>`;
}

/** What an extension offers for one folder. It may change what this person sees, so all is loaded anew. */
function FolderSettings({ section, folder, close }) {
  const { A } = useApp();
  const done = () => {
    close();
    A.refreshAll().catch(() => {});
  };
  return html`<${Dialog} title=${`${section.label}: ${folder.name}`} onClose=${done}>
    <${ExtSection} section=${section} about=${{ folderId: folder.id, close: done }} />
  </${Dialog}>`;
}

function Preview({ d, close }) {
  const { S, A } = useApp();
  const s = docStatus(d, S.open);
  const values = d.fields.filter((f) => fieldText(f)).slice(0, 6);
  return html`<section class="co co-d last" aria-label="Vorschau" data-key="doc"><header><${IconBtn} n="arrow-left" s=${16} class="co-back" label="Zurück zum Ordner" onClick=${close} /><h2>${d.title}</h2><${Menu} label=${'Aktionen für ' + d.title} items=${docMenu(d, S, A)} /></header>
    <div class="co-l">${isRead(d) ? html`<${Evidence} key=${d.id} doc=${d} />` : null}
      <dl><dt>Status</dt><dd class=${'stt ' + s.tone}>${s.text}</dd><dt>Schema</dt><dd>${schemaOf(S, d)?.name ?? 'Ohne Schema'}</dd><dt>Datum</dt><dd class="num">${showDate(d.date)}</dd>${values.map((f) => html`<${Fragment} key=${f.key}><dt>${f.label}</dt><dd class="num">${fieldText(f)}</dd></${Fragment}>`)}</dl></div>
    <footer><${Btn} kind="primary" onClick=${() => nav('doc/' + d.id)}>Öffnen</${Btn}></footer></section>`;
}
