// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Schema library, editor and wizard. */
import {
  SCHEMA_FIELD_ROLES,
  SCHEMA_FIELD_ROLE_LABELS,
  fieldRoleFitsType,
  isDateFieldRole,
} from '@docuvate/contracts';
import { Fragment, useEffect, useState } from 'react';

import { api } from '../api/client.js';
import { toDraft } from '../api/workspace.js';
import { ExtSection, useExtSections } from '../components/extSection.js';
import { Badge, Btn, Dialog, Empty, Field, Head, IconBtn, IconPick, Menu, Page, Switch } from '../components/kit.js';
import { Bar, FromMarket, ListBar, NoHits, Note, Tag } from '../components/parts.js';
import { Select } from '../components/select.js';
import { Topbar } from '../components/shell.js';
import { confTone } from '../components/ui.js';
import { fmtDate, pct } from '../lib/format.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { matches, plural } from '../lib/values.js';
import { useApp } from '../state/context.js';
import { FIELD_TYPES, sf, typeOf } from '../state/fieldTypes.js';
import { can } from '../state/model.js';
import { SCHEMAS, SCHEMA_ICONS } from '../state/workspace.js';
import {
  CATALOG_TYPE_LABEL,
  SubmitDialog,
  catalogDiff,
  catalogFrom,
  catalogRef,
  loadMarketplace,
} from './marketplace.js';
import { Evidence } from './tasks.js';

/** Deleting a schema takes its values and published revisions with it, so the question says so. */
function askDeleteSchema(S, A, s, then) {
  const n = S.docs.filter((d) => d.schema === s.id).length;
  A.ask(
    `Schema „${s.name}“ löschen?`,
    n
      ? `${plural(n, 'Dokument hat', 'Dokumente haben')} danach keine gelesenen Angaben mehr. Auch veröffentlichte Fassungen werden gelöscht; exportieren Sie sie vorher unter „Daten“, wenn Sie sie brauchen. Die Dokumente selbst bleiben.`
      : 'Kein Dokument benutzt es.',
    () => {
      then?.();
      A.deleteSchema(s.id);
    }
  );
}

/* ---------- schema studio ---------- */
export function SchemaLibrary({ sub }) {
  const { S, A } = useApp();
  const mayAdd = can(S, 'schemas.create');
  const [newOpen, setNewOpen] = useState(sub === 'new' && mayAdd);
  const [catalog, setCatalog] = useState(null);
  const [q, setQ] = useState('');
  const list = S.schemas.filter((s) => matches(q, s.name, s.desc, ...s.fields.map((f) => f.name)));
  const view = S.settings.schemasView ?? 'cards';
  useEffect(() => {
    if (newOpen && !catalog)
      loadMarketplace()
        .then(setCatalog)
        .catch(() => setCatalog({ schemas: [] }));
  }, [newOpen]);
  const importFile = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (j.format !== 'docuvate-schema' || !Array.isArray(j.draft?.fields))
        throw new Error('Keine Docuvate-Schemadatei');
      const labelIds = (j.labels || [])
        .map((n) => S.tags.find((t) => t.name === n)?.id)
        .filter(Boolean);
      const id = await A.newSchema(
        j.name || f.name.replace(/\.dvschema\.json$|\.json$/, ''),
        j.icon,
        {
          desc: j.description || '',
          fields: j.draft.fields.map((x) => ({
            key: x.key,
            name: x.label,
            type: { number: 'decimal' }[x.fieldType] || x.fieldType,
            required: x.required,
            desc: x.description,
            pos: x.positiveExamples || [],
            neg: x.negativeExamples || [],
            showInFilter: x.showInFilter,
            role: x.role || null,
          })),
          assign: { labelIds },
        }
      );
      if (id) nav('schema/' + id);
    } catch (err) {
      A.toast('Import fehlgeschlagen: ' + err.message);
    }
  };
  const close = () => {
    setNewOpen(false);
    if (sub === 'new') nav('schemas', { replace: true });
  };
  const make = async (...args) => {
    close();
    return A.newSchema(...args);
  };
  const state = (s) => (s.active ? `Version ${s.version} aktiv` : 'Entwurf, noch nicht aktiv');
  const figures = (s) =>
    `${plural(s.fields.length, 'Feld', 'Felder')} · ${plural(S.docs.filter((d) => d.schema === s.id).length, 'Dokument', 'Dokumente')}${s.quality == null ? '' : ` · ${pct(s.quality)} richtig gelesen`}`;
  const menu = (s) =>
    html`<${Menu}
      label=${'Aktionen für ' + s.name}
      items=${[
        {
          t: can(S, 'schemas.edit') ? 'Bearbeiten' : 'Öffnen',
          icon: can(S, 'schemas.edit') ? 'pencil' : 'blocks',
          run: () => nav('schema/' + s.id),
        },
        s.active && { t: 'Daten zeigen', icon: 'table-2', run: () => nav('data/' + s.id) },
        mayAdd && {
          t: 'Duplizieren',
          icon: 'copy',
          run: async () => {
            const id = await A.newSchema(s.name, s.icon, s);
            if (id) nav('schema/' + id);
          },
        },
        can(S, 'schemas.delete') && {
          t: 'Löschen …',
          icon: 'trash-2',
          red: true,
          run: () => askDeleteSchema(S, A, s),
        },
      ]}
    />`;
  const card = (s) =>
    html`<div key=${s.id} class="box schc">
      <span class="tc-h"
        ><span class="ic"><${Icon} n=${s.icon} s=${18} /></span
        ><span class="tc-n"
          ><a href=${BASE + 'schema/' + s.id}><b>${s.name}</b></a
          ><small>${state(s)} ${s.catalog ? html`<${FromMarket} />` : null}</small></span
        >${menu(s)}</span
      ><span>${s.desc}</span><span class="soft num">${figures(s)}</span>
    </div>`;
  const row = (s) =>
    html`<div key=${s.id} class="row">
      <span class="ic"><${Icon} n=${s.icon} s=${18} /></span>
      <a href=${BASE + 'schema/' + s.id}
        ><b>${s.name} ${s.catalog ? html`<${FromMarket} />` : null}</b
        >${s.desc ? html`<small>${s.desc}</small>` : null}</a
      >
      <small class="num more r">${state(s)}<br />${figures(s)}</small>${menu(s)}
    </div>`;
  return html`<${Page} crumbs=${[{ t: 'Schemas' }]}><${Head} title="Schemas" text="Ein Schema beschreibt, welche Werte Docuvate aus einer Dokumentart lesen soll. Jeder Wert bleibt mit seinem Beleg verknüpft.">${mayAdd ? html`<${Fragment}><label class="btn"><${Icon} n="file-input" />Importieren<input type="file" accept=".json,application/json" hidden onChange=${importFile} /></label><${Btn} kind="primary" icon="plus" onClick=${() => setNewOpen(true)}>Neues Schema</${Btn}></${Fragment}>` : null}</${Head}>
    ${S.schemas.length ? null : html`<${Empty} icon="blocks" title="Noch kein Schema">${mayAdd ? html`<p>Beginnen Sie mit einem fertigen Schema aus dem Marktplatz, etwa für Rechnungen oder Verträge.</p><${Btn} kind="primary" icon="store" onClick=${() => nav('marketplace')}>Zum Marktplatz</${Btn}>` : null}</${Empty}>`}
    ${
      S.schemas.length
        ? html`<${ListBar}
            label="Schemas durchsuchen"
            q=${q}
            setQ=${setQ}
            view=${view}
            setView=${(v) => A.keepView({ schemasView: v })}
          />`
        : null
    }
    ${
      S.schemas.length && !list.length
        ? html`<${NoHits} text="Kein Schema passt zur Suche." reset=${() => setQ('')} />`
        : view === 'cards'
          ? html`<div class="tgrid">${list.map(card)}</div>`
          : list.length
            ? html`<div class="rows ents box0">${list.map(row)}</div>`
            : null
    }
    ${
      newOpen
        ? html`<${Dialog} title="Neues Schema" onClose=${close}><div class="picks">
      <button type="button" onClick=${() => nav('schemas/wizard')}><${Icon} n="wand-sparkles" s=${20} /><span><b>Aus Beispieldokumenten</b><small>Docuvate schlägt die Felder vor, die es darin findet. Sie entscheiden.</small></span></button>
      <button type="button" onClick=${async () => {
        const id = await make('Neues Schema');
        if (id) nav('schema/' + id);
      }}><${Icon} n="square-plus" s=${20} /><span><b>Leer beginnen</b><small>Felder selbst anlegen.</small></span></button></div>
      ${
        catalog?.schemas.length
          ? html`<h3 class="sec">Aus dem Marktplatz</h3>
              <div class="chips">
                ${catalog.schemas.slice(0, 8).map(
                  (t) =>
                    html`<${Btn}
                      key=${t.id}
                      onClick=${async () => {
                        const id = await make(t.name, t.icon, catalogFrom(t), catalogRef(t));
                        if (id) nav('schema/' + id + '/assign');
                      }}
                    >
                      ${t.name}
                    </${Btn}>`
                )}
              </div>`
          : null
      }
      ${
        S.schemas.length
          ? html`<h3 class="sec">Vorhandenes kopieren</h3>
              <div class="chips">
                ${S.schemas.map(
                  (x) =>
                    html`<${Btn}
                      key=${x.id}
                      onClick=${async () => {
                        const id = await make(x.name, x.icon, x);
                        if (id) nav('schema/' + id);
                      }}
                    >
                      ${x.name}
                    </${Btn}>`
                )}
              </div>`
          : null
      }</${Dialog}>`
        : null
    }</${Page}>`;
}

export function SchemaEditor({ id, sub }) {
  const { S, A } = useApp();
  const s = S.schemas.find((x) => x.id === id);
  const sections = useExtSections('schemaSections');
  const [tab, setTab] = useState(['assign', 'versions', 'quality'].includes(sub) ? sub : 'fields');
  const [selId, setSelId] = useState(s?.fields[0]?.id);
  const [sample, setSample] = useState(null);
  const [market, setMarket] = useState(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [diffOpen, setDiffOpen] = useState(false);
  useEffect(() => {
    loadMarketplace()
      .then(setMarket)
      .catch(() => {});
  }, []);
  if (!s)
    return html`<div class="empty"><h3>Schema nicht gefunden</h3><a class="btn" href=${BASE + 'schemas'}>Zur Übersicht</a></div>`;
  const may = can(S, 'schemas.edit');
  const upd = (patch) => A.updateSchema(s.id, { ...patch, dirty: true });
  const sel = s.fields.find((x) => x.id === selId);
  const updField = (patch) =>
    upd({
      fields: s.fields.map((x) =>
        x.id === sel.id ? { ...x, ...patch, id: patch.key ?? x.id } : x
      ),
    });
  const addField = () => {
    let k = 'feld_' + (s.fields.length + 1);
    while (s.fields.some((x) => x.key === k)) k += '_';
    const nf = sf(k, 'Neues Feld', 'text');
    upd({ fields: [...s.fields, nf] });
    setSelId(nf.id);
    setTab('fields');
  };
  const docs = S.docs.filter((d) => d.schema === s.id);
  const sampleDoc =
    docs.find((d) => d.id === sample) ||
    docs.find((d) => sel && d.fields.some((x) => x.key === sel.key && x.raw)) ||
    docs[0];
  const sampleVal = sampleDoc && sel ? sampleDoc.fields.find((x) => x.key === sel.key) : null;
  const TABS = [
    ['fields', 'Felder'],
    ['assign', 'Zuordnung'],
    ['quality', 'Qualität'],
    ['versions', 'Versionen'],
    ...sections.map((x) => ['ext:' + x.id, x.label]),
  ];
  const section = sections.find((x) => 'ext:' + x.id === tab);
  const origin = s.catalog && market?.schemas.find((x) => x.id === s.catalog.id);
  const update = origin && origin.version > s.catalog.version ? origin : null;
  const diff = update ? catalogDiff(s, update) : null;
  const exportJson = () => {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              format: 'docuvate-schema',
              version: 1,
              name: s.name,
              description: s.desc,
              icon: s.icon,
              draft: { ...toDraft(s), labelIds: [] },
              labels: s.assign.labels,
            },
            null,
            2
          ),
        ],
        { type: 'application/json' }
      )
    );
    const el = Object.assign(document.createElement('a'), {
      href: url,
      download: s.name + '.dvschema.json',
    });
    document.body.append(el);
    el.click();
    el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Schemas', href: BASE + 'schemas' }, { t: s.name }]} />
  <div class="se-wrap">
    <div class="se-tabs" role="tablist">
      ${TABS.map(([k, l]) => html`<button key=${k} role="tab" aria-selected=${tab === k} class=${'rtab' + (tab === k ? ' on' : '')} onClick=${() => setTab(k)}>${l}</button>`)}
      <span style=${{ marginLeft: 'auto', display: 'flex', gap: 'var(--dv-space-xs)', alignItems: 'center' }}>
        ${s.dirty ? html`<${Badge} tone="warn">Entwurf v${s.versions.length + 1}</${Badge}>` : s.active ? html`<${Badge} tone="ok">v${s.version} aktiv</${Badge}>` : html`<${Badge}>nicht aktiv</${Badge}>`}
        <${Btn} kind="sm" icon="download" onClick=${exportJson}>Export</${Btn}>
        ${may ? html`<${Btn} kind="sm" icon="share-2" disabled=${!s.fields.length} title="Für den Marktplatz einreichen" onClick=${() => setSubmitOpen(true)}>Einreichen</${Btn}>
        <${Btn} kind="sm primary" icon="rocket" disabled=${!s.dirty || !s.fields.length} title=${!s.fields.length ? 'Mindestens ein Feld anlegen' : s.dirty ? '' : 'Keine Änderungen gegenüber der aktiven Version'} onClick=${() => A.activateSchema(s.id)}>v${s.versions.length + 1} aktivieren</${Btn}>` : html`<${Badge}>Nur ansehen</${Badge}>`}
        <${Menu} label="Weitere Aktionen" items=${[
          may && {
            t: 'Name und Beschreibung',
            icon: 'pencil',
            run: () => setDialog('name'),
          },
          may && { t: 'Symbol ändern', icon: 'image', run: () => setDialog('icon') },
          can(S, 'schemas.delete') && {
            t: 'Löschen …',
            icon: 'trash-2',
            red: true,
            run: () => askDeleteSchema(S, A, s, () => nav('schemas')),
          },
        ]} />
      </span>
    </div>
    ${
      update && may
        ? html`<div class="se-update" role="status"><${Icon} n="sparkles" s=${15} c="var(--dv-color-accent-fill-hover)" /><span>Der Marktplatz hat Version ${update.version} von „${update.name}“${diff.added.length ? ` mit ${diff.added.length} neuen Feld${diff.added.length === 1 ? '' : 'ern'}` : ''}.</span>
      <${Btn} kind="sm" onClick=${() => setDiffOpen(!diffOpen)} aria-expanded=${diffOpen}>Änderungen</${Btn}><${Btn} kind="sm primary" onClick=${() => A.applyCatalogUpdate(s.id, update)}>Aktualisieren</${Btn}>
      ${diffOpen ? html`<div class="se-diff">${diff.added.map((f) => html`<div key=${'a' + f.key}><${Badge} tone="ok">neu</${Badge}> <b>${f.label}</b> <span class="muted">${CATALOG_TYPE_LABEL[f.type] ?? f.type}${f.description ? ' · ' + f.description : ''}</span></div>`)}${diff.renamed.map((f) => html`<div key=${'r' + f.key}><${Badge}>umbenannt</${Badge}> ${s.fields.find((x) => x.key === f.key).name} → <b>${f.label}</b> <span class="muted">(Ihr Name bleibt)</span></div>`)}${!diff.added.length && !diff.renamed.length ? html`<div class="muted">Nur Beschreibungen geändert. Ihre Felder bleiben unverändert.</div>` : null}<div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>Beim Aktualisieren kommen neue Felder dazu. Ihre eigenen Felder und Namen bleiben.</div></div>` : null}
    </div>`
        : null
    }
    <div class="se-body">${
      section
        ? html`<div class="pad" style=${{ maxWidth: 780 }}><${ExtSection} key=${tab} section=${section} about=${{ schemaId: s.id }} /></div>`
        : tab === 'assign'
        ? html`<fieldset class="plain" disabled=${!may}><${SchemaAssign} s=${s} upd=${upd} /></fieldset>`
        : tab === 'quality'
          ? html`<${SchemaQuality} s=${s} />`
          : tab === 'versions'
            ? html`<fieldset class="plain" disabled=${!may}><${SchemaVersions} s=${s} /></fieldset>`
            : html`<div class="se">
                <aside class="pane l" style=${{ width: 'auto' }} aria-label="Felder">
                  <div class="pane-h">
                    Felder<span class="r"
                      >${may ? html`<${IconBtn} n="plus" s=${15} label="Feld hinzufügen" style=${{ width: 24, height: 24 }} onClick=${addField} />` : null}</span>
                  </div>
                  <div style=${{ padding: 'var(--dv-space-xs)' }}>
                    ${s.fields.map((x) => html`<button key=${x.id} class=${'ol-item' + (selId === x.id ? ' on' : '')} onClick=${() => setSelId(x.id)}><${Icon} n=${typeOf(x.type).icon} s=${14} />${x.name}${x.required ? html`<span class="req">*</span>` : null}</button>`)}
                  </div>
                </aside>
                <section style=${{ overflow: 'auto', padding: 'var(--dv-space-sm) var(--dv-space-md)' }}>
                  ${
                    !sel
                      ? html`<div class="empty">
                          ${may ? html`<${Fragment}><p>Legen Sie links ein Feld an.</p>
                          <${Btn} onClick=${addField}>Feld hinzufügen</${Btn}></${Fragment}>` : html`<p>Noch kein Feld.</p>`}
                        </div>`
                      : html`<fieldset class="plain" disabled=${!may}><${FieldDef}
                          key=${sel.id}
                          fl=${sel}
                          keys=${s.fields.filter((x) => x !== sel).map((x) => x.key)}
                          upd=${updField}
                          onDelete=${() =>
                            A.ask(
                              `Feld „${sel.name}“ löschen?`,
                              'Der Entwurf ändert sich sofort. Für Dokumente gilt das erst, wenn Sie ihn aktivieren.',
                              () => {
                                upd({ fields: s.fields.filter((x) => x !== sel) });
                                setSelId(s.fields.find((x) => x !== sel)?.id);
                              }
                            )}
                        /></fieldset>`
                  }
                </section>
                <aside class="pane r" aria-label="Beispiel">
                  <div class="pane-h">Beispiel und Beleg</div>
                  <div style=${{ padding: 'var(--dv-space-sm)', display: 'grid', gap: 'var(--dv-space-xs)' }}>
                    ${
                      docs.length
                        ? html`<${Select}
                              aria-label="Beispieldokument"
                              value=${sampleDoc?.id}
                              set=${setSample}
                              options=${docs.map((d) => [d.id, d.title])}
                            />
                            <div class="ui">
                              <${Evidence}
                                key=${sampleDoc.id}
                                doc=${sampleDoc}
                                fieldKey=${sel?.key}
                              />
                            </div>
                            ${
                              sel
                                ? html`<div>
                                    <div class="section-t" style=${{ marginTop: 0 }}>
                                      „${sel.name}“ in diesem Dokument
                                    </div>
                                    ${
                                      sampleVal?.raw
                                        ? html`<div class="crop"><mark>${sampleVal.raw}</mark></div>
                                            <${Badge} tone=${confTone(sampleVal.conf)}>${pct(sampleVal.conf)}</${Badge}>`
                                        : html`<p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>
                                              Nicht gefunden. Markieren Sie die Stelle im Editor;
                                              die Markierung wird zum Lernbeispiel.
                                            </p>
                                            <a class="btn sm" href=${BASE + 'doc/' + sampleDoc.id}
                                              >Im Editor öffnen</a
                                            >`
                                    }
                                  </div>`
                                : null
                            }`
                        : html`<p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>
                            Noch kein Dokument mit diesem Schema. Weisen Sie unter „Zuordnung“ ein
                            Label zu.
                          </p>`
                    }
                  </div>
                </aside>
              </div>`
    }</div>
  </div>${submitOpen && html`<${SubmitDialog} initialSchemaId=${s.id} categories=${market?.categories ?? []} onClose=${() => setSubmitOpen(false)} />`}
  ${dialog === 'icon' ? html`<${IconPick} value=${s.icon} icons=${SCHEMA_ICONS} set=${(icon) => A.updateSchema(s.id, { icon })} onClose=${() => setDialog(null)} />` : null}${dialog === 'name' ? html`<${SchemaName} s=${s} save=${(patch) => A.updateSchema(s.id, patch)} onClose=${() => setDialog(null)} />` : null}
  </${Fragment}>`;
}

function SchemaName({ s, save, onClose }) {
  const [name, setName] = useState(s.name);
  const [desc, setDesc] = useState(s.desc);
  const ok = () => {
    if (!name.trim()) return;
    save({ name: name.trim(), desc: desc.trim() });
    onClose();
  };
  return html`<${Dialog} title="Name und Beschreibung" onClose=${onClose} foot=${html`<${Btn} onClick=${onClose}>Abbrechen</${Btn}><${Btn} kind="primary" disabled=${!name.trim()} onClick=${ok}>Speichern</${Btn}>`}><form onSubmit=${(
    e
  ) => {
    e.preventDefault();
    ok();
  }}><${Field} label="Name des Schemas"><input value=${name} maxLength="80" onChange=${(e) => setName(e.target.value)} /></${Field}></form><${Field} label="Beschreibung"><textarea rows="2" maxLength="300" value=${desc} onChange=${(e) => setDesc(e.target.value)}></textarea></${Field}></${Dialog}>`;
}

const SCHEMA_TYPES = ['text', 'date', 'decimal', 'currency'];

function FieldDef({ fl, keys, upd, onDelete }) {
  const [pos, setPos] = useState('');
  const [neg, setNeg] = useState('');
  const keyTaken = keys.includes(fl.key);
  return html`<div style=${{ maxWidth: 640 }}>
    <div style=${{ display: 'flex', alignItems: 'center', gap: 'var(--dv-space-xs)', marginBottom: 'var(--dv-space-xs)' }}>
      <input
        class="input"
        style=${{ fontSize: 'var(--dv-font-size-md)', fontWeight: 'var(--dv-font-weight-semibold)', height: 34 }}
        value=${fl.name}
        onInput=${(e) => upd({ name: e.target.value })}
        aria-label="Feldname"
      /><${Btn} kind="sm danger" icon="trash-2" onClick=${onDelete}>Entfernen
      </${Btn}>
    </div>
    <div class="form-row">
      <label for="fd-desc">Bedeutung</label
      ><textarea
        id="fd-desc"
        class="input"
        rows="2"
        placeholder="Was genau ist gemeint – und was nicht?"
        value=${fl.desc}
        onInput=${(e) => upd({ desc: e.target.value })}
      ></textarea>
    </div>
    <div class="form-row" style=${{ alignItems: 'start' }}>
      <label style=${{ paddingTop: 'var(--dv-space-xs)' }}>Datentyp</label>
      <div class="typegrid">
        ${FIELD_TYPES.filter((t) => SCHEMA_TYPES.includes(t.id)).map((t) => html`<button key=${t.id} class=${fl.type === t.id ? 'on' : ''} aria-pressed=${fl.type === t.id} onClick=${() => upd({ type: t.id, ...(fl.role && !fieldRoleFitsType(fl.role, t.id) ? { role: null } : {}) })}><${Icon} n=${t.icon} s=${14} />${t.id === 'decimal' ? 'Zahl' : t.label}</button>`)}
      </div>
    </div>
    ${
      fl.type !== 'text'
        ? html`<div class="form-row">
            <label for="fd-role">Rolle</label
            ><span style=${{ display: 'grid', gap: 'var(--dv-space-2xs)', minWidth: 0 }}
              ><${Select}
                id="fd-role"
                style=${{ maxWidth: 220 }}
                value=${fl.role || ''}
                set=${(role) => upd({ role: role || null })}
                options=${[['', 'Keine'], ...SCHEMA_FIELD_ROLES.filter((r) => fieldRoleFitsType(r, fl.type)).map((r) => [r, SCHEMA_FIELD_ROLE_LABELS[r]])]}
              /><span class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}
                >${isDateFieldRole(fl.role) ? 'Mit Rolle erscheint das Datum im Kalender und auf der Übersicht.' : fl.role === 'reference' ? 'Dokumente mit derselben Nummer gehören zusammen, zum Beispiel ein Vertrag mit Nachträgen oder Abschlags- und Schlussrechnungen.' : fl.role ? 'Mit Rolle zählt der Betrag bei Zahlungen und Ausgaben.' : 'Wofür der Wert steht. Der Typ bleibt für Erkennung und Prüfung zuständig.'}</span
              ></span
            >
          </div>`
        : null
    }
    <div class="form-row">
      <label>Pflicht</label
      ><span style=${{ display: 'flex', gap: 'var(--dv-space-xs)', alignItems: 'center' }}
        ><${Switch} on=${fl.required} set=${(v) => upd({ required: v })} label="Pflichtfeld" /><span
          class="muted"
          style=${{ fontSize: 'var(--dv-font-size-xs)' }}
          >${fl.required ? 'Fehlt der Wert, entsteht eine Aufgabe.' : 'Optional.'}</span
        ></span
      >
    </div>
    <div class="form-row">
      <label>Als Filter</label
      ><${Switch}
        on=${!!fl.showInFilter}
        set=${(v) => upd({ showInFilter: v })}
        label="In Filtern anbieten"
      />
    </div>
    <div class="form-row" style=${{ alignItems: 'start' }}>
      <label style=${{ paddingTop: 'var(--dv-space-2xs)' }}>Positive Beispiele</label>
      <div>
        <div class="ex">
          ${fl.pos.map((p) => html`<${Tag} key=${p} removeLabel=${'Entfernen: ' + p} remove=${() => upd({ pos: fl.pos.filter((x) => x !== p) })}>${p}</${Tag}>`)}
        </div>
        <input
          class="input"
          placeholder="Beispielwert, Enter"
          value=${pos}
          onInput=${(e) => setPos(e.target.value)}
          onKeyDown=${(e) => {
            if (e.key === 'Enter' && pos.trim()) {
              upd({ pos: [...new Set([...fl.pos, pos.trim()])] });
              setPos('');
            }
          }}
        />
      </div>
    </div>
    <div class="form-row" style=${{ alignItems: 'start' }}>
      <label style=${{ paddingTop: 'var(--dv-space-2xs)' }}>Negative Beispiele</label>
      <div>
        <div class="ex">
          ${fl.neg.map((p) => html`<${Tag} key=${p} removeLabel=${'Entfernen: ' + p} remove=${() => upd({ neg: fl.neg.filter((x) => x !== p) })}>${p}</${Tag}>`)}
        </div>
        <input
          class="input"
          placeholder="Ähnlich, aber nicht gemeint, Enter"
          value=${neg}
          onInput=${(e) => setNeg(e.target.value)}
          onKeyDown=${(e) => {
            if (e.key === 'Enter' && neg.trim()) {
              upd({ neg: [...new Set([...fl.neg, neg.trim()])] });
              setNeg('');
            }
          }}
        />
      </div>
    </div>
    <p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>
      Beispiele trainieren die semantische Erkennung. Schlüsselwörter oder reguläre Ausdrücke sind
      nicht nötig.
    </p>
    <details class="adv">
      <summary>Erweitert</summary>
      <div class="form-row">
        <label for="fd-key">Technischer Name</label
        ><input
          id="fd-key"
          class="input"
          value=${fl.key}
          onInput=${(e) => upd({ key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })}
        />${keyTaken ? html`<span class="muted" style=${{ color: 'var(--dv-color-error-text)', fontSize: 'var(--dv-font-size-xs)' }}>Name schon vergeben</span>` : null}
      </div>
      <p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>
        Ändern Sie den technischen Namen nicht mehr, wenn Daten schon veröffentlicht sind:
        Veröffentlichte Fassungen verweisen darauf.
      </p>
    </details>
  </div>`;
}

function SchemaAssign({ s, upd }) {
  const { S } = useApp();
  const tags = S.tags.filter((t) => !t.isInbox);
  return html`<div class="pad" style=${{ maxWidth: 780 }}>
    <h2 style=${{ fontSize: 'var(--dv-font-size-md)', margin: '0 0 var(--dv-space-xs)' }}>Wann gilt dieses Schema?</h2>
    <p class="muted" style=${{ marginTop: 0 }}>
      Dokumente mit einem dieser Labels erhalten das Schema. Ohne Label gilt es für alle Dokumente.
    </p>
    <div class="srow">
      <div>
        <div class="n">Labels</div>
        <div class="d">
          Labels vergeben Sie selbst oder bestätigen die Vorschläge unter „Aufgaben“.
        </div>
      </div>
      <div style=${{ display: 'flex', gap: 'var(--dv-space-2xs)', flexWrap: 'wrap', alignItems: 'center' }}>
        ${s.assign.labelIds.map((id) => {
          const t = tags.find((x) => x.id === id);
          return html`<${Tag} key=${id} c=${t?.color} removeLabel=${'Label entfernen: ' + (t?.name ?? '')} remove=${() => upd({ assign: { ...s.assign, labelIds: s.assign.labelIds.filter((x) => x !== id), labels: s.assign.labels.filter((n) => n !== t?.name) } })}>${t?.name ?? id}</${Tag}>`;
        })}
        <${Select} style=${{ width: 180 }} aria-label="Label hinzufügen" placeholder="Label hinzufügen …" set=${(
          id
        ) => {
          const t = tags.find((x) => x.id === id);
          upd({
            assign: {
              ...s.assign,
              labelIds: [...s.assign.labelIds, t.id],
              labels: [...s.assign.labels, t.name],
            },
          });
        }} options=${tags.filter((t) => !s.assign.labelIds.includes(t.id)).map((t) => [t.id, t.name])} /></div></div>
    <p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>Die Zuordnung gilt ab der nächsten aktivierten Version.</p></div>`;
}

function SchemaQuality({ s }) {
  const [q, setQ] = useState(null);
  useEffect(() => {
    if (!s.active) {
      setQ({ inactive: true });
      return;
    }
    api(`/extraction-schemas/${s.id}/quality`)
      .then(setQ)
      .catch((e) => setQ({ error: e.message }));
  }, [s.id, s.version]);
  const bar = (v) =>
    v == null
      ? html`<span class="muted">—</span>`
      : html`<span class="num" style=${{ display: 'inline-flex', alignItems: 'center', gap: 'var(--dv-space-xs)' }}><${Bar} value=${v} tone=${v >= 0.9 ? 'ok' : v >= 0.7 ? 'warn' : 'err'} />${pct(v)}</span>`;
  return html`<div class="pad" style=${{ maxWidth: 900 }}>
    <h2 style=${{ fontSize: 'var(--dv-font-size-md)', margin: '0 0 var(--dv-space-xs)' }}>Wie gut Docuvate dieses Schema liest</h2>
    <p class="muted" style=${{ marginTop: 0 }}>Gemessen nur an Ihren Entscheidungen: Bestätigt heißt richtig erkannt, korrigiert heißt falsch erkannt, ergänzt heißt übersehen. Ungeprüfte Werte zählen nicht.</p>
    ${
      !q
        ? html`<p class="muted">Wird berechnet …</p>`
        : q.inactive
          ? html`<p class="muted">Aktivieren Sie eine Version, dann wird gemessen.</p>`
          : q.error
            ? html`<${Note} tone="err">${q.error}</${Note}>`
            : html`<section class="panel">
                  <table class="grid">
                    <thead>
                      <tr>
                        <th>Feld</th>
                        <th class="r">Mit Wert</th>
                        <th class="r">Bestätigt</th>
                        <th class="r">Korrigiert</th>
                        <th class="r">Ergänzt</th>
                        <th>Genauigkeit</th>
                        <th>Abdeckung</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${q.fields.map(
                        (f) =>
                          html`<tr key=${f.key}>
                            <td>${f.label}</td>
                            <td class="r num">${f.withValue} / ${q.documents}</td>
                            <td class="r num">${f.confirmed}</td>
                            <td class="r num">${f.corrected}</td>
                            <td class="r num">${f.added}</td>
                            <td>${bar(f.accuracy)}</td>
                            <td>${bar(f.coverage)}</td>
                          </tr>`
                      )}
                    </tbody>
                  </table>
                </section>
                <p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>
                  ${q.documents} Dokumente${q.truncated ? ' (die neuesten 500)' : ''} · Version
                  ${q.schemaVersion}. Werte unter der Konfidenzschwelle landen immer in „Aufgaben“.
                </p>`
    }
  </div>`;
}

function SchemaVersions({ s }) {
  const { A } = useApp();
  return html`<div class="pad" style=${{ maxWidth: 780 }}><h2 style=${{ fontSize: 'var(--dv-font-size-md)', margin: '0 0 var(--dv-space-xs)' }}>Versionen</h2><section class="panel">
    ${s.dirty ? html`<div class="task"><div class="ti" style=${{ background: 'var(--dv-color-warn-soft)', color: 'var(--dv-color-warn)' }}><${Icon} n="pencil" /></div><div><div class="tt">v${s.versions.length + 1} · Entwurf</div><div class="td">Änderungen gegenüber der aktiven Version; erst „aktivieren“ wirkt auf Dokumente.</div></div></div>` : null}
    ${
      s.versions.length
        ? s.versions.map(
            (v) =>
              html`<div key=${v.v} class="task"><div class="ti" style=${{ background: v.active ? 'var(--dv-color-ok-soft)' : 'var(--dv-color-bg-muted)', color: v.active ? 'var(--dv-color-ok)' : 'var(--dv-color-text-subtle)' }}><${Icon} n=${v.active ? 'circle-check' : 'history'} /></div><div><div class="tt">Version ${v.v}${v.active ? ' · aktiv' : ''}</div><div class="td">${fmtDate(v.date)}${v.note ? ' · ' + v.note : ''}</div></div>${v.active ? null : html`<${Btn} kind="sm" onClick=${() => A.activateVersion(s.id, v.v)}>Diese Version aktivieren</${Btn}>`}</div>`
          )
        : html`<p class="muted" style=${{ padding: 'var(--dv-space-sm)' }}>Noch keine Version. Aktivieren Sie den Entwurf, damit Docuvate danach sucht.</p>`
    }
  </section></div>`;
}

/* Schema from example documents: proposes the fields Docuvate already finds in the chosen
 * documents (with how often and example values); the person picks, names and activates. */
export function SchemaWizard() {
  const { S, A } = useApp();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState([]);
  const [name, setName] = useState('');
  const [props, setProps] = useState([]);
  const [busy, setBusy] = useState(false);
  const cands = S.docs.filter(
    (d) => !['failed', 'queued', 'processing', 'uploaded'].includes(d.state)
  );
  const analyse = () => {
    const by = new Map();
    for (const d of S.docs.filter((x) => picked.includes(x.id))) {
      for (const f of d.api?.extraction?.fields ?? []) {
        const key = f.key.replace(/^(global|suggestion):/, '');
        const v = String(f.value ?? '').trim();
        if (!v) continue;
        const e = by.get(key) ?? { key, seen: new Set(), values: [], conf: [] };
        e.seen.add(d.id);
        if (e.values.length < 5 && !e.values.includes(v)) e.values.push(v);
        if (f.confidence != null) e.conf.push(f.confidence);
        by.set(key, e);
      }
    }
    const known = new Map(S.schemas.flatMap((x) => x.fields).map((f) => [f.key, f]));
    setProps(
      [...by.values()]
        .sort((x, y) => y.seen.size - x.seen.size)
        .map((e) => {
          const k = known.get(e.key);
          const num = e.values.every(
            (v) => /\d/.test(v) && /^[^A-Za-z]*$/.test(v.replace(/EUR|CHF|USD|GBP/g, ''))
          );
          return {
            id: e.key,
            key: e.key,
            name: k?.name ?? e.key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()),
            type:
              k?.type ??
              (num
                ? e.values.some((v) => /€|EUR|CHF|\$|£/.test(v))
                  ? 'currency'
                  : 'decimal'
                : 'text'),
            seen: e.seen.size,
            conf: e.conf.length ? e.conf.reduce((p, c) => p + c, 0) / e.conf.length : null,
            values: e.values,
            st: e.seen.size * 2 >= picked.length ? 'ok' : 'open',
          };
        })
    );
    setStep(1);
  };
  const create = async () => {
    setBusy(true);
    const fields = props
      .filter((p) => p.st === 'ok')
      .map((p) => ({ ...sf(p.key, p.name, p.type), pos: p.values.slice(0, 3) }));
    const id = await A.newSchema(name.trim() || 'Neues Schema', 'file-text', {
      desc: `Aus ${picked.length} Beispieldokumenten.`,
      fields,
      assign: { labelIds: [] },
    });
    setBusy(false);
    if (id) nav('schema/' + id + '/assign');
  };
  const STEPS = ['Beispiele wählen', 'Felder prüfen'];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Schemas', href: BASE + 'schemas' }, { t: 'Aus Beispielen' }]} /><div class="content"><div class="pad" style=${{ maxWidth: 980 }}>
    <div class="wsteps">${STEPS.map((l, i) => html`<span key=${l} class=${i === step ? 'on' : i < step ? 'done' : ''}>${i < step ? html`<${Icon} n="check" s=${12} />` : html`<b class="num">${i + 1}</b>`} ${l}</span>`)}</div>
    ${
      step === 0
        ? html`<div class="ph"><div><h1 style=${{ fontSize: 'var(--dv-font-size-md)' }}>Wählen Sie 3–10 typische Dokumente</h1><p>Docuvate schlägt die Felder vor, die es in diesen Dokumenten bereits findet. Je unterschiedlicher die Layouts, desto besser.</p></div><div class="act"><${Btn} kind="primary" disabled=${picked.length < 1} onClick=${analyse}>Weiter (${picked.length})</${Btn}></div></div>
      ${cands.length ? html`<section class="panel">${cands.map((d) => html`<label key=${d.id} class="task" style=${{ cursor: 'pointer' }}><input type="checkbox" checked=${picked.includes(d.id)} onChange=${() => setPicked(picked.includes(d.id) ? picked.filter((x) => x !== d.id) : [...picked, d.id])} /><div><div class="tt">${d.title}</div><div class="td">${d.from} · ${fmtDate(d.date)}${d.schema ? ' · Schema ' + (SCHEMAS.find((x) => x.id === d.schema)?.name ?? '') : ''}</div></div></label>`)}</section>` : html`<div class="empty"><h3>Noch keine analysierten Dokumente</h3><p>Importieren Sie zuerst Beispiele.</p></div>`}`
        : html`<div class="ph"><div><h1 style=${{ fontSize: 'var(--dv-font-size-md)' }}>Vorgeschlagene Felder</h1><p>Übernehmen Sie, was zur Dokumentart gehört. Fehlende Felder legen Sie danach im Schema an und markieren sie im Editor.</p></div><div class="act"><${Btn} onClick=${() => setStep(0)}>Zurück</${Btn}></div></div>
      <div class="form-row"><label for="wz-name">Name</label><input id="wz-name" class="input" placeholder="z. B. Lieferschein" value=${name} onInput=${(e) => setName(e.target.value)} /></div>
      ${
        props.length
          ? html`<section class="panel"><table class="grid"><thead><tr><th></th><th>Feld</th><th>Typ</th><th class="r">Gefunden</th><th>Beispiele</th></tr></thead><tbody>
        ${props.map(
          (
            p
          ) => html`<tr key=${p.id}><td><input type="checkbox" aria-label=${'Übernehmen: ' + p.name} checked=${p.st === 'ok'} onChange=${() => setProps(props.map((x) => (x.id === p.id ? { ...x, st: x.st === 'ok' ? 'open' : 'ok' } : x)))} /></td>
          <td><input class="input" aria-label="Feldname" value=${p.name} onInput=${(e) => setProps(props.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))} /></td>
          <td><${Select} aria-label="Typ" value=${p.type} set=${(type) => setProps(props.map((x) => (x.id === p.id ? { ...x, type } : x)))} options=${FIELD_TYPES.filter((t) => SCHEMA_TYPES.includes(t.id)).map((t) => [t.id, t.id === 'decimal' ? 'Zahl' : t.label])} /></td>
          <td class="r num">${p.seen} / ${picked.length}</td><td class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${p.values.join(' · ')}</td></tr>`
        )}
      </tbody></table></section>`
          : html`<div class="empty"><h3>Keine Felder gefunden</h3><p>In diesen Dokumenten erkennt Docuvate noch keine Werte. Legen Sie ein leeres Schema an und markieren Sie die Felder im Editor.</p></div>`
      }
      <div style=${{ marginTop: 'var(--dv-space-sm)' }}><${Btn} kind="primary" disabled=${busy} onClick=${create}>${busy ? 'Wird angelegt …' : 'Schema anlegen'}</${Btn}></div>`
    }
  </div></div></${Fragment}>`;
}
