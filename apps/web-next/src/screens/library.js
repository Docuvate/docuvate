// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* All documents as a list: search, filters, sorting, actions on many. */
import { Fragment, useEffect, useMemo, useState } from 'react';

import { Btn, Empty, Head, Menu, Page, useNarrow } from '../components/kit.js';
import { Search, Tag } from '../components/parts.js';
import { Select } from '../components/select.js';
import { NotFound } from '../components/ui.js';
import { downloadCsv } from '../lib-csv.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { plural, showDate, showMoney, showNumber, fieldText } from '../lib/values.js';
import { useApp } from '../state/context.js';
import { STAGES } from '../state/fieldTypes.js';
import {
  amountOf,
  docStatus,
  folderPath,
  folderTree,
  can,
  mayEdit,
  schemaOf,
  targets,
  within,
} from '../state/model.js';
import { DOCS_CRUMB, Views, docIcon, docMenu } from './documents.js';

const STATUS = [
  ['', 'Jeder Status'],
  ['open', 'Mit Aufgaben'],
  ['ok', 'Vollständig'],
  ['running', 'Wird gelesen'],
];
const PAGE = 200;

/** `scope`: folder, label, none (without schema) or processing; `id` the folder or label. */
export function Library({ scope, id }) {
  const { S, A } = useApp();
  const narrow = useNarrow(600);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('date');
  const [status, setStatus] = useState('');
  const [schema, setSchema] = useState('');
  const [values, setValues] = useState({});
  const [filterOpen, setFilterOpen] = useState(false);
  const [sel, setSel] = useState([]);
  const [limit, setLimit] = useState(PAGE);
  const reset = () => {
    setQ('');
    setStatus('');
    setSchema('');
    setValues({});
  };
  useEffect(() => {
    reset();
    setSel([]);
    setSchema(scope === 'none' ? '-' : '');
    setStatus(scope === 'processing' ? 'running' : '');
  }, [scope, id]);
  useEffect(() => {
    setValues({});
  }, [schema]);
  useEffect(() => {
    setLimit(PAGE);
  }, [scope, id, q, status, schema, sort]);

  const folder = scope === 'folder' ? S.folders.find((f) => f.id === id) : null;
  const label = scope === 'label' ? S.tags.find((t) => t.id === id) : null;
  const base = useMemo(() => {
    if (folder) {
      const ids = within(S, folder.id);
      return S.docs.filter((d) => ids.includes(d.folder));
    }
    return label ? S.docs.filter((d) => d.labelIds.includes(label.id)) : S.docs;
  }, [S.docs, S.folders, folder?.id, label?.id]);
  const facts = useMemo(
    () =>
      new Map(base.map((d) => [d.id, { status: docStatus(d, S.open), amount: amountOf(S, d) }])),
    [base, S.open, S.schemas]
  );
  const needle = q.trim().toLowerCase();
  const one = (d, key) => {
    const f = d.fields.find((x) => x.key === key);
    return f ? fieldText(f) : '';
  };
  const total = (d) => facts.get(d.id).amount?.v ?? -Infinity;
  const list = useMemo(
    () =>
      base
        .filter(
          (d) =>
            (!needle ||
              `${d.title} ${d.file}`.toLowerCase().includes(needle) ||
              d.fields.some((f) => fieldText(f).toLowerCase().includes(needle))) &&
            (!schema || (schema === '-' ? !d.schema : d.schema === schema)) &&
            Object.entries(values).every(([k, v]) => !v || one(d, k) === v) &&
            (!status || facts.get(d.id).status.id === status)
        )
        .sort(
          {
            date: (a, b) => b.date.localeCompare(a.date),
            old: (a, b) => a.date.localeCompare(b.date),
            name: (a, b) => a.title.localeCompare(b.title, 'de', { numeric: true }),
            sum: (a, b) => total(b) - total(a),
          }[sort]
        ),
    [base, facts, needle, schema, values, status, sort]
  );
  if ((scope === 'folder' && !folder) || (scope === 'label' && !label))
    return html`<${NotFound}
      crumbs=${[DOCS_CRUMB]}
      title=${scope === 'folder' ? 'Diesen Ordner gibt es nicht' : 'Dieses Label gibt es nicht'}
      text="Vielleicht wurde es gelöscht."
      back="documents"
      backLabel="Zu den Dokumenten"
    />`;

  const name = folder ? folder.name : label ? label.name : 'Alle Dokumente';
  const facets = (S.schemas.find((s) => s.id === schema)?.fields ?? [])
    .filter((f) => f.showInFilter)
    .map((f) => ({
      f,
      options: [
        ...new Set(
          base
            .filter((d) => d.schema === schema)
            .map((d) => one(d, f.key))
            .filter(Boolean)
        ),
      ].sort((a, b) => a.localeCompare(b, 'de', { numeric: true })),
    }))
    .filter((x) => x.options.length > 1);
  const picked = sel.filter((x) => list.some((d) => d.id === x));
  const all = list.length > 0 && picked.length === list.length;
  const toggle = (x) => setSel(sel.includes(x) ? sel.filter((y) => y !== x) : [...sel, x]);
  const csv = (docs) =>
    downloadCsv(
      'dokumente.csv',
      ['Titel', 'Datei', 'Schema', 'Ordner', 'Labels', 'Datum', 'Status', 'Betrag', 'Währung'],
      docs.map((d) => {
        const a = amountOf(S, d);
        return [
          d.title,
          d.file,
          schemaOf(S, d)?.name ?? '',
          folderPath(S, d.folder),
          d.labels.join(', '),
          showDate(d.date),
          docStatus(d, S.open).text,
          a ? showNumber(a.v, 2) : '',
          a?.cur ?? '',
        ];
      })
    );
  const set = [folder || label, status, schema, ...Object.values(values), sort !== 'date'].filter(
    Boolean
  ).length;
  const labels = S.tags.filter((t) => !t.isInbox);
  const done = () => setSel([]);
  const every = (right) => S.docs.every((d) => !picked.includes(d.id) || mayEdit(S, d, right));
  const editable = every('documents.edit');

  const batch = () => html`<b class="num">${picked.length} ausgewählt</b>
    ${
      editable
        ? html`<${Menu} label="Verschieben nach" align="left" width=${260} tcls="btn" trigger=${html`<${Fragment}><${Icon} n="folder" />Verschieben</${Fragment}>`} items=${[
            { t: 'Kein Ordner', run: () => A.moveDocs(picked, null).then(done) },
            ...targets(S).map((f) => ({
              t: folderPath(S, f.id),
              run: () => A.moveDocs(picked, f.id).then(done),
            })),
          ]} />
    ${labels.length ? html`<${Menu} label="Label vergeben" align="left" tcls="btn" trigger=${html`<${Fragment}><${Icon} n="tag" />Label</${Fragment}>`} items=${labels.map((t) => ({ t: t.name, dot: t.color || 'var(--dv-color-text-subtle)', run: () => A.addLabelTo(picked, t) }))} />` : null}
    <${Btn} icon="refresh-cw" onClick=${() => A.retryMany(picked).then(done)}>Neu lesen</${Btn}>`
        : html`<span class="soft">Mindestens ein Dokument können Sie nur ansehen.</span>`
    }
    ${can(S, 'documents.export') ? html`<${Btn} icon="download" onClick=${() => csv(S.docs.filter((d) => picked.includes(d.id)))}>CSV</${Btn}>` : null}${every('documents.delete') ? html`<${Btn} icon="trash-2" kind="danger" onClick=${() => A.askDeleteDocs(picked, done)}>Löschen</${Btn}>` : null}<${Btn} kind="ghost" onClick=${done}>Auswahl aufheben</${Btn}>`;

  const filters = () =>
    html`<${Search} label=${`In „${name}“ suchen`} value=${q} set=${setQ} />
      ${narrow ? html`<${Btn} icon="list-filter" aria-expanded=${filterOpen} onClick=${() => setFilterOpen(!filterOpen)}>Filter${set ? ` (${set})` : ''}</${Btn}>` : null}
      ${
        !narrow || filterOpen
          ? html`<${ScopeMenus} folder=${folder} label=${label} labels=${labels} />
              <${Select} aria-label="Status" value=${status} set=${setStatus} options=${STATUS} />
              <${Select}
                aria-label="Schema"
                value=${schema}
                set=${setSchema}
                options=${[['', 'Jedes Schema'], ...S.schemas.filter((s) => s.active).map((s) => [s.id, s.name]), ['-', 'Ohne Schema']]}
              />
              ${facets.map(
                ({ f, options }) =>
                  html`<${Select}
                    key=${f.key}
                    aria-label=${f.name}
                    value=${values[f.key]}
                    set=${(v) => setValues({ ...values, [f.key]: v })}
                    options=${[['', f.name + ': alle'], ...options.map((v) => [v, v])]}
                  />`
              )}
              <${Select}
                aria-label="Sortierung"
                value=${sort}
                set=${setSort}
                options=${[
                  ['date', 'Neueste zuerst'],
                  ['old', 'Älteste zuerst'],
                  ['name', 'Titel A–Z'],
                  ['sum', 'Betrag absteigend'],
                ]}
              />`
          : null
      }
      ${can(S, 'documents.export') ? html`<${Btn} icon="download" disabled=${!list.length} onClick=${() => csv(list)}>CSV</${Btn}>` : null}`;

  const row = (d) => {
    const s = facts.get(d.id).status;
    const a = facts.get(d.id).amount;
    const sch = schemaOf(S, d);
    const where = folder ? '' : folderPath(S, d.folder);
    return html`<div key=${d.id} class=${'li' + (picked.includes(d.id) ? ' picked' : '')}>
      <input
        type="checkbox"
        aria-label=${'Auswählen: ' + d.title}
        checked=${picked.includes(d.id)}
        onChange=${() => toggle(d.id)}
      />
      <a href=${BASE + 'doc/' + d.id}
        ><${Icon} n=${docIcon(d)} s=${18} /><span
          ><b>${d.title}</b
          ><small
            >${sch?.name ?? (d.state === 'processing' ? STAGES[d.stage ?? 2] + ' …' : 'Ohne Schema')}${where ? ' · ' + where : ''}</small
          ></span
        ></a
      >
      <span class="c-l"
        >${labels.filter((t) => d.labelIds.includes(t.id)).map((t) => html`<${Tag} key=${t.id} c=${t.color || 'var(--dv-color-text-subtle)'}>${t.name}</${Tag}>`)}</span
      ><span class="c-d num">${showDate(d.date)}</span
      ><span class="c-a num">${a ? showMoney(a.v, a.cur) : ''}</span>
      <span class="c-s"
        >${s.id === 'open' ? html`<a href=${BASE + 'tasks/' + d.id} class=${'stt ' + s.tone}>${s.text}</a>` : html`<span class=${'stt ' + s.tone}>${s.text}</span>`}</span
      >
      <${Menu} label=${'Aktionen für ' + d.title} items=${docMenu(d, S, A)} />
    </div>`;
  };
  const crumbs = folder || label ? [DOCS_CRUMB, { t: name }] : [{ t: 'Dokumente' }];
  return html`<${Page} crumbs=${crumbs}><${Head} title=${name} text=${plural(base.length, 'Dokument', 'Dokumente')}><${Views} on="list" folder=${folder?.id} /></${Head}>
    ${base.length ? html`<div class="bar-t">${picked.length ? batch() : filters()}</div>` : null}
    ${
      list.length
        ? html`<div class="list box0">
              <div class="li li-h">
                <input
                  type="checkbox"
                  aria-label="Alle auswählen"
                  checked=${all}
                  ref=${(el) => el && (el.indeterminate = picked.length > 0 && !all)}
                  onChange=${() => setSel(all ? [] : list.map((d) => d.id))}
                /><span>Dokument</span><span class="c-l">Labels</span><span class="c-d">Datum</span
                ><span class="c-a">Betrag</span><span class="c-s">Status</span><span></span>
              </div>
              ${list.slice(0, limit).map(row)}
            </div>
            ${list.length > limit ? html`<${Btn} onClick=${() => setLimit(limit + PAGE)}>Weitere ${Math.min(PAGE, list.length - limit)} von ${list.length} zeigen</${Btn}>` : null}`
        : base.length
          ? html`<${Empty} icon="search" title="Keine Treffer"><p>Kein Dokument passt zu Suche und Filter.</p><${Btn} onClick=${reset}>Suche und Filter zurücksetzen</${Btn}></${Empty}>`
          : html`<${Empty} icon=${label ? 'tag' : 'folder-open'} title=${folder || label ? 'Hier ist noch nichts' : 'Noch keine Dokumente'}><p>${label ? 'Wählen Sie Dokumente in der Liste aus und vergeben Sie dort das Label.' : !can(S, 'documents.create') ? '' : folder ? 'Verschieben Sie Dokumente in diesen Ordner oder importieren Sie neue.' : 'Importieren Sie PDF, Fotos, Scans oder Office-Dateien.'}</p>${can(S, 'documents.create') ? html`<${Btn} kind="primary" icon="upload" onClick=${() => A.setImportOpen(true)}>Importieren</${Btn}>` : null}</${Empty}>`
    }</${Page}>`;
}

/** Folder and label as filters: both can grow without limit, so they are searchable lists. */
function ScopeMenus({ folder, label, labels }) {
  const { S } = useApp();
  const text = (icon, name) =>
    html`<${Fragment}><${Icon} n=${icon} /><span>${name}</span><${Icon} n="chevron-down" s=${14} /></${Fragment}>`;
  return html`<${Fragment}>${
    S.folders.length
      ? html`<${Menu}
          label="Ordner filtern"
          align="left"
          width=${260}
          tcls=${'btn' + (folder ? ' sel-t' : '')}
          trigger=${text('folder', folder?.name ?? 'Ordner')}
          items=${[
            { t: 'Alle Ordner', on: !folder, run: () => nav('documents') },
            ...folderTree(S).map((f) => ({
              t: folderPath(S, f.id),
              on: f.id === folder?.id,
              run: () => nav('documents/folder/' + f.id),
            })),
          ]}
        />`
      : null
  }${
    labels.length
      ? html`<${Menu}
          label="Label filtern"
          align="left"
          width=${240}
          tcls=${'btn' + (label ? ' sel-t' : '')}
          trigger=${text('tag', label?.name ?? 'Label')}
          items=${[
            { t: 'Alle Labels', on: !label, run: () => nav('documents') },
            ...labels.map((t) => ({
              t: t.name,
              dot: t.color || 'var(--dv-color-text-subtle)',
              on: t.id === label?.id,
              run: () => nav('documents/label/' + t.id),
            })),
          ]}
        />`
      : null
  }</${Fragment}>`;
}
