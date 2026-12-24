// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Marketplace for schemas and label sets. */
import { AUTOMATION_TEMPLATES, MARKETPLACE_REJECTION_MIN_LENGTH } from '@docuvate/contracts';
import { useEffect, useState } from 'react';

import * as Api from '../api/actions.js';
import { Badge, Btn, Dialog, Dot, Empty, Field, Head, Page } from '../components/kit.js';
import { fmtNum } from '../lib/format.js';
import { BASE, Icon, Swatch, html } from '../lib/html.js';
import { nav, queryParam } from '../lib/router.js';
import { useApp } from '../state/context.js';
import { sf } from '../state/fieldTypes.js';
import { TemplateDialog } from './automations.js';

/* Marketplace: shipped and community schemas and label sets from the API, with adoption counts. */
let marketPromise = null;

export const loadMarketplace = (fresh = false) => {
  if (fresh) marketPromise = null;
  return (marketPromise ??= Api.getMarketplace().catch((e) => {
    marketPromise = null;
    throw e;
  }));
};

export const CATALOG_TYPE_LABEL = {
  text: 'Text',
  date: 'Datum',
  decimal: 'Zahl',
  currency: 'Geldbetrag',
};

export const catalogFrom = (c) => ({
  desc: c.description,
  fields: c.fields.map((f) =>
    sf(f.key, f.label, f.type, f.required, {
      desc: f.description || '',
      pos: f.examples || [],
      role: f.role || null,
    })
  ),
  assign: { labelIds: [] },
});

export const catalogRef = (c) => ({ id: c.id, version: c.version });

/* What a newer gallery version adds or renames compared with the user's schema. Own fields stay untouched. */
export function catalogDiff(s, entry) {
  const mine = new Map(s.fields.map((f) => [f.key, f]));
  const added = entry.fields.filter((f) => !mine.has(f.key));
  const renamed = entry.fields.filter((f) => mine.has(f.key) && mine.get(f.key).name !== f.label);
  return { added, renamed };
}

const SUBMISSION_STATUS = {
  pending: ['In Prüfung', 'warn'],
  published: ['Veröffentlicht', 'ok'],
  merged: ['Übernommen', 'ok'],
  rejected: ['Abgelehnt', 'err'],
};

const CC_BY = html`<a
  href="https://creativecommons.org/licenses/by/4.0/deed.de"
  target="_blank"
  rel="noreferrer"
  >CC BY 4.0</a
>`;

const usesLabel = (n) => (n === 1 ? '1 Arbeitsbereich' : `${fmtNum(n)} Arbeitsbereiche`);

const labelKey = (n) => n.trim().toLowerCase();

/* State of a label set in this workspace: which of its labels exist, and whether a newer version adds some. */
function labelSetState(set, tags) {
  const have = new Map(tags.map((t) => [labelKey(t.name), t]));
  const present = set.labels.filter((l) => have.has(labelKey(l.name)));
  const fromSet = tags.filter((t) => t.catalog?.id === set.id);
  const outdated = fromSet.length > 0 && fromSet.some((t) => t.catalog.version < set.version);
  return {
    present,
    missing: set.labels.filter((l) => !have.has(labelKey(l.name))),
    adopted: fromSet.length > 0,
    outdated,
  };
}

export function SubmitDialog({
  onClose,
  initialKind = 'schema',
  initialSchemaId,
  categories,
  again,
}) {
  const { S, A } = useApp();
  const myLabels = S.tags.filter((t) => !t.isInbox);
  const [kind, setKind] = useState(initialKind);
  const [schemaId, setSchemaId] = useState(
    initialSchemaId ||
      S.schemas.find((x) => x.name === again?.name)?.id ||
      S.schemas.find((x) => x.fields.length)?.id ||
      ''
  );
  const [labelIds, setLabelIds] = useState([]);
  const [setName, setSetName] = useState(again?.kind === 'labels' ? again.name : '');
  const [setDesc, setSetDesc] = useState(again?.kind === 'labels' ? (again.description ?? '') : '');
  const [category, setCategory] = useState(again?.category ?? categories[0]?.id ?? 'privat');
  const [tags, setTags] = useState('');
  const [author, setAuthor] = useState(S.user?.name ?? '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const sc = S.schemas.find((x) => x.id === schemaId);
  const replaces = kind === 'schema' && sc?.catalog?.id.startsWith('c-') ? sc.catalog.id : '';
  const ready = kind === 'schema' ? !!sc : labelIds.length > 0 && setName.trim();
  const toggle = (id) =>
    setLabelIds(labelIds.includes(id) ? labelIds.filter((x) => x !== id) : [...labelIds, id]);
  async function send() {
    setBusy(true);
    const common = {
      kind,
      category,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      authorName: author.trim(),
      note: note.trim(),
    };
    try {
      await Api.submitToMarketplace(
        kind === 'schema'
          ? { ...common, schemaId, ...(replaces ? { replacesEntryId: replaces } : {}) }
          : {
              ...common,
              labelIds,
              name: setName.trim(),
              description: setDesc.trim(),
              icon: 'package',
            }
      );
      A.toast('Eingereicht. Sie sehen den Status unter „Meine Einreichungen“.');
      onClose(true);
    } catch (e) {
      A.toast(
        e.key?.includes('notYourEntry')
          ? 'Dieser Eintrag stammt von jemand anderem. Speichern Sie eine Kopie, um sie einzureichen.'
          : e.key?.includes('tooManyPending')
            ? 'Sie haben schon fünf Einreichungen in Prüfung.'
            : 'Nicht eingereicht: ' + e.message
      );
      setBusy(false);
    }
  }
  return html`<${Dialog} title="Für den Marktplatz einreichen" onClose=${() => onClose(false)} foot=${html`<${Btn} onClick=${() => onClose(false)}>Abbrechen</${Btn}><${Btn} kind="primary" icon="send" disabled=${busy || !ready} onClick=${send}>Einreichen</${Btn}>`}>
    ${
      again?.reviewNote
        ? html`<p class="note warn-n">
            <${Icon} n="info" /><span><b>Grund der Ablehnung:</b> ${again.reviewNote}</span>
          </p>`
        : null
    }
    <div class="cs-form">
      <div class="seg" role="group" aria-label="Art">${[
        ['schema', 'Schema'],
        ['labels', 'Label-Set'],
      ].map(
        ([k, l]) =>
          html`<button
            key=${k}
            class=${kind === k ? 'on' : ''}
            aria-pressed=${kind === k}
            onClick=${() => setKind(k)}
          >
            ${l}
          </button>`
      )}</div>
      ${
        kind === 'schema'
          ? html` <div class="form-row">
                <label for="sub-schema">Schema</label
                ><select
                  id="sub-schema"
                  class="input"
                  value=${schemaId}
                  onChange=${(e) => setSchemaId(e.target.value)}
                >
                  ${S.schemas.filter((x) => x.fields.length).map((x) => html`<option key=${x.id} value=${x.id}>${x.name} · ${x.fields.length} Felder</option>`)}
                </select>
              </div>
              ${replaces ? html`<p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)', margin: 0 }}>Dieses Schema stammt aus dem Marktplatz. Wenn Sie es selbst eingereicht haben, wird daraus eine neue Version.</p>` : null}`
          : html` <div class="form-row">
                <label for="sub-name">Name des Sets</label
                ><input
                  id="sub-name"
                  class="input"
                  maxlength="80"
                  placeholder="z. B. Hundehaltung"
                  value=${setName}
                  onInput=${(e) => setSetName(e.target.value)}
                />
              </div>
              <div class="form-row">
                <label for="sub-desc">Wofür?</label
                ><input
                  id="sub-desc"
                  class="input"
                  maxlength="500"
                  value=${setDesc}
                  onInput=${(e) => setSetDesc(e.target.value)}
                />
              </div>
              <div class="form-row">
                <label>Labels (${labelIds.length})</label>
                <div class="lbl-pick">
                  ${myLabels.length ? myLabels.map((t) => html`<label key=${t.id} class="lbl-opt"><input type="checkbox" checked=${labelIds.includes(t.id)} onChange=${() => toggle(t.id)} /><${Swatch} c=${t.color} />${t.name}${t.description ? '' : html`<span class="muted" title="Ohne Beschreibung erkennt Docuvate das Label erst nach ein paar Bestätigungen.">· ohne Beschreibung</span>`}</label>`) : html`<span class="muted">Noch keine Labels angelegt.</span>`}
                </div>
              </div>`
      }
      <div class="form-row"><label for="sub-cat">Kategorie</label><select id="sub-cat" class="input" value=${category} onChange=${(e) => setCategory(e.target.value)}>${categories.map((c) => html`<option key=${c.id} value=${c.id}>${c.label}</option>`)}</select></div>
      <div class="form-row"><label for="sub-tags">Stichwörter</label><input id="sub-tags" class="input" placeholder="z. B. Steuer, Hund" value=${tags} onInput=${(e) => setTags(e.target.value)} /></div>
      <div class="form-row"><label for="sub-author">Angezeigt als</label><input id="sub-author" class="input" maxlength="80" value=${author} onInput=${(e) => setAuthor(e.target.value)} /></div>
      <div class="form-row"><label for="sub-note">Hinweis für die Prüfung</label><textarea id="sub-note" class="input" rows="3" maxlength="1000" placeholder="Für welche Dokumente ist es gedacht?" value=${note} onInput=${(e) => setNote(e.target.value)}></textarea></div>
      <p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)', margin: 0 }}>Eingereicht werden nur Namen, Beschreibungen, Farben und Felddefinitionen. Dokumente, Beispielwerte und Zuordnungen bleiben in Ihrem Arbeitsbereich. Nach der Prüfung kann der Eintrag auch öffentlich zu sehen sein, mit dem Namen unter „Angezeigt als“. Mit dem Einreichen stellen Sie den Eintrag unter ${CC_BY}.</p>
    </div></${Dialog}>`;
}

function MySubmissions({ refresh, onAgain }) {
  const [list, setList] = useState(null);
  useEffect(() => {
    Api.myMarketplaceSubmissions()
      .then(setList)
      .catch(() => setList([]));
  }, [refresh]);
  if (!list?.length) return null;
  return html`<h2 class="sec">Meine Einreichungen</h2>
    <div class="subs">
      ${list.map((x) => {
        const [text, tone] = SUBMISSION_STATUS[x.status];
        return html`<div class="note" key=${x.id}><${Icon} n=${x.kind === 'labels' ? 'tags' : 'blocks'} /><span><b>${x.name}</b> <small class="soft">${x.kind === 'labels' ? 'Label-Set' : 'Schema'} · ${new Date(x.createdAt).toLocaleDateString('de-DE')}</small>${x.reviewNote ? html`<small class="why">${x.status === 'rejected' ? html`<b>Grund:</b> ` : null}${x.reviewNote}</small>` : null}</span><${Badge} tone=${tone}>${text}</${Badge}>${x.status === 'rejected' ? html`<${Btn} onClick=${() => onAgain(x)}>Neu einreichen</${Btn}>` : null}</div>`;
      })}
    </div>`;
}

/** A rejection needs a reason the other person can act on. */
function RejectDialog({ x, onClose, onReject }) {
  const [reason, setReason] = useState('');
  const missing = MARKETPLACE_REJECTION_MIN_LENGTH - reason.trim().length;
  return html`<${Dialog} title=${`„${x.name}“ ablehnen`} onClose=${onClose} foot=${html`<${Btn} onClick=${onClose}>Abbrechen</${Btn}><${Btn} kind="danger solid" disabled=${missing > 0} onClick=${() => onReject(reason.trim())}>Ablehnen</${Btn}>`}><${Field} label="Grund" hint=${missing > 0 ? `Mindestens ${MARKETPLACE_REJECTION_MIN_LENGTH} Zeichen. Die einreichende Person liest diesen Text.` : 'Die einreichende Person liest diesen Text und kann danach neu einreichen.'}><textarea rows="4" maxLength="1000" placeholder="Was fehlt oder stimmt nicht?" value=${reason} onChange=${(e) => setReason(e.target.value)}></textarea></${Field}></${Dialog}>`;
}

export function MarketReview() {
  const { A } = useApp();
  const [list, setList] = useState(null);
  const [cats, setCats] = useState([]);
  const [rejecting, setRejecting] = useState(null);
  const load = () =>
    Api.pendingMarketplaceSubmissions()
      .then(setList)
      .catch((e) => {
        setList([]);
        A.toast(e.message);
      });
  useEffect(() => {
    load();
    loadMarketplace()
      .then((m) => setCats(m.categories))
      .catch(() => {});
  }, []);
  const catLabel = (id) => cats.find((c) => c.id === id)?.label ?? id;
  async function decide(x, decision, reason = '') {
    try {
      await Api.reviewMarketplaceSubmission(x.id, decision, reason);
      A.toast(decision === 'publish' ? `„${x.name}“ ist jetzt im Marktplatz.` : 'Abgelehnt.');
      loadMarketplace(true);
      load();
    } catch (e) {
      A.toast('Nicht gespeichert: ' + e.message);
    }
  }
  if (!list) return html`<p class="muted">Wird geladen …</p>`;
  if (!list.length)
    return html`<div class="empty">
      <h3>Nichts zu prüfen</h3>
      <p>Neue Einreichungen aus dem Marktplatz erscheinen hier.</p>
    </div>`;
  return html`<div style=${{ display: 'grid', gap: 'var(--dv-space-sm)' }}>
    ${list.map(
      (x) =>
        html`<div key=${x.id} class="box" style=${{ display: 'grid', gap: 'var(--dv-space-xs)' }}>
          <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)', alignItems: 'center', flexWrap: 'wrap' }}>
            <${Icon} n=${x.kind === 'labels' ? 'tags' : x.icon} /><b>${x.name}</b
            ><span class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}
              >${x.kind === 'labels' ? 'Label-Set' : 'Schema'} · ${catLabel(x.category)} · von
              ${x.authorName || 'ohne Namen'} ·
              ${new Date(x.createdAt).toLocaleDateString('de-DE')}</span
            >${x.replacesEntryId ? html`<span class="badge b-neutral" style=${{ marginLeft: 'auto' }}>Neue Version</span>` : null}
          </div>
          ${x.description ? html`<div class="t2" style=${{ fontSize: 'var(--dv-font-size-compact)' }}>${x.description}</div>` : null}
          ${x.note ? html`<div class="reason"><${Icon} n="message-square" /><span>${x.note}</span></div>` : null}
          ${
            x.kind === 'labels'
              ? html`<table class="gal-fields">
                  <tbody>
                    ${x.labels.map(
                      (l) =>
                        html`<tr key=${l.name}>
                          <td>
                            <${Swatch} c=${l.color} />
                            <b>${l.name}</b
                            >${l.description ? html`<div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${l.description}</div>` : html`<div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>ohne Beschreibung</div>`}
                          </td>
                        </tr>`
                    )}
                  </tbody>
                </table>`
              : html`<table class="gal-fields">
                  <tbody>
                    ${x.fields.map(
                      (f) =>
                        html`<tr key=${f.key}>
                          <td>
                            <b>${f.label}</b>${f.required ? ' *' : ''}<span class="muted">
                              · ${f.key}</span
                            >${f.description ? html`<div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${f.description}</div>` : null}
                          </td>
                          <td class="muted">${CATALOG_TYPE_LABEL[f.type] ?? f.type}</td>
                        </tr>`
                    )}
                  </tbody>
                </table>`
          }
          <div style=${{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--dv-space-xs)' }}>
            <button class="btn" onClick=${() => setRejecting(x)}>Ablehnen …</button
            ><button class="btn primary" onClick=${() => decide(x, 'publish')}>
              <${Icon} n="check" s=${14} />Veröffentlichen
            </button>
          </div>
        </div>`
    )}${
      rejecting
        ? html`<${RejectDialog}
            x=${rejecting}
            onClose=${() => setRejecting(null)}
            onReject=${(reason) => {
              setRejecting(null);
              decide(rejecting, 'reject', reason);
            }}
          />`
        : null
    }
  </div>`;
}

export function Marketplace({ tab = 'schemas' }) {
  const { S, A } = useApp();
  const [market, setMarket] = useState(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [pick, setPick] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [submit, setSubmit] = useState(null);
  const [subRefresh, setSubRefresh] = useState(0);
  useEffect(() => {
    loadMarketplace(true)
      .then((m) => {
        setMarket(m);
        const want = queryParam('schema') || queryParam('labels');
        if (want) {
          const e = (tab === 'labels' ? m.labelSets : m.schemas).find((x) => x.id === want);
          if (e) show(e);
        }
      })
      .catch((e) => setError(e.message));
  }, []);
  const show = (e) => {
    setOpen(e ? { ...e, kind: tab } : null);
    if (tab === 'automations') return;
    if (e && tab === 'labels') setPick(labelSetState(e, S.tags).missing.map((l) => l.name));
    history.replaceState(
      null,
      '',
      BASE +
        'marketplace' +
        (tab === 'labels' ? '/labels' : '') +
        (e ? `?${tab === 'labels' ? 'labels' : 'schema'}=` + encodeURIComponent(e.id) : '')
    );
  };
  const existing = (c) =>
    S.schemas.find((x) => x.catalog?.id === c.id) ??
    S.schemas.find((x) => x.name.trim().toLowerCase() === c.name.toLowerCase());
  const entries = !market
    ? []
    : { labels: market.labelSets, schemas: market.schemas, automations: AUTOMATION_TEMPLATES }[tab];
  const text = (c) =>
    [
      c.name,
      c.description ?? c.desc,
      ...(c.tags ?? []),
      ...(c.labels ?? []).map((l) => l.name),
      ...(c.fields ?? []).map((f) => f.label),
    ]
      .join(' ')
      .toLowerCase();
  const list = entries.filter(
    (c) =>
      (filter === 'all' || c.category === filter) &&
      (!q.trim() || text(c).includes(q.trim().toLowerCase()))
  );
  const catLabel = (id) => market?.categories.find((x) => x.id === id)?.label ?? id;
  async function adoptSchema(c) {
    setBusy(true);
    const id = await A.newSchema(c.name, c.icon, catalogFrom(c), catalogRef(c));
    setBusy(false);
    if (id) {
      loadMarketplace(true);
      A.toast(`„${c.name}“ übernommen. Weisen Sie jetzt Dokumente zu.`);
      nav('schema/' + id + '/assign');
    }
  }
  async function adoptLabels(c, names) {
    setBusy(true);
    const r = await A.adoptLabelSet(c.id, names);
    setBusy(false);
    if (r) {
      loadMarketplace(true)
        .then(setMarket)
        .catch(() => {});
      show(null);
    }
  }
  const counts = {
    schemas: market?.schemas.length,
    labels: market?.labelSets.length,
    automations: AUTOMATION_TEMPLATES.length,
  };
  const categories =
    tab === 'automations'
      ? [...new Set(AUTOMATION_TEMPLATES.map((t) => t.category))].map((c) => ({ id: c, label: c }))
      : (market?.categories.filter((c) => entries.some((e) => e.category === c.id)) ?? []);
  const badge = (c) => {
    if (tab === 'automations') return null;
    if (tab === 'labels') {
      const st = labelSetState(c, S.tags);
      if (st.outdated) return html`<${Badge} tone="warn">Update</${Badge}>`;
      if (!st.missing.length) return html`<${Badge} tone="ok">Vorhanden</${Badge}>`;
      return st.present.length
        ? html`<${Badge}>${st.present.length}/${c.labels.length}</${Badge}>`
        : null;
    }
    const have = existing(c);
    if (!have) return null;
    return have.catalog?.id === c.id && have.catalog.version < c.version
      ? html`<${Badge} tone="warn">Update</${Badge}>`
      : html`<${Badge} tone="ok">Vorhanden</${Badge}>`;
  };
  const info = (c) =>
    [
      tab === 'automations' ? c.category : catLabel(c.category),
      tab === 'labels' && `${c.labels.length} Labels`,
      tab === 'schemas' && `${c.fields.length} Felder`,
      c.source === 'community' && 'Community',
    ]
      .filter(Boolean)
      .join(' · ');
  const entry = (c) =>
    html`<button type="button" key=${c.id} class="box schc" onClick=${() => show(c)}>
      <span class="tc-h"
        ><span class="ic"><${Icon} n=${c.icon} s=${18} /></span
        ><span class="tc-n"><b>${c.name}</b><small>${info(c)}</small></span
        >${badge(c)}</span
      ><span>${c.description ?? c.desc}</span>
      ${c.labels ? html`<span class="chips">${c.labels.slice(0, 6).map((l) => html`<span key=${l.name} class="tagc"><${Dot} c=${l.color} />${l.name}</span>`)}${c.labels.length > 6 ? html`<span class="soft">+${c.labels.length - 6}</span>` : null}</span>` : null}
      ${c.tags?.length || c.adoptions ? html`<span class="chips">${(c.tags ?? []).map((t) => html`<${Badge} key=${t}>${t}</${Badge}>`)}${c.adoptions ? html`<span class="soft num">in ${usesLabel(c.adoptions)}</span>` : null}</span>` : null}
    </button>`;
  return html`<${Page} crumbs=${[{ t: 'Marktplatz' }]}><${Head} title="Marktplatz" text="Fertige Schemas, Label-Sets und Automationen. Übernehmen, anpassen, fertig. Alles landet als Kopie bei Ihnen; neue Versionen bietet Docuvate Ihnen an."><${Btn} icon="share-2" disabled=${!market} onClick=${() => setSubmit({})}>Eigenes einreichen</${Btn}></${Head}>
    <div class="tabs" role="tablist">${[
      ['schemas', 'Schemas', ''],
      ['labels', 'Label-Sets', '/labels'],
      ['automations', 'Automationen', '/automations'],
    ].map(
      ([k, l, path]) =>
        html`<a key=${k} role="tab" aria-selected=${tab === k} href=${BASE + 'marketplace' + path}
          >${l} <span class="soft num">${counts[k]}</span></a
        >`
    )}</div>
    ${tab === 'automations' ? null : html`<${MySubmissions} refresh=${subRefresh} onAgain=${setSubmit} />`}
    ${error ? html`<div class="note err-n" role="alert"><${Icon} n="triangle-alert" /><span>${error}</span></div>` : null}${!market && !error ? html`<p class="soft">Wird geladen …</p>` : null}
    ${
      market
        ? html`<div class="bar-t">
              <label class="search"
                ><${Icon} n="search" /><input
                  type="search"
                  aria-label="Marktplatz durchsuchen"
                  placeholder=${{ labels: 'Suchen, z. B. Steuer oder Vermietung', schemas: 'Suchen, z. B. Rechnung oder Zählerstand', automations: 'Suchen, z. B. Fristen' }[tab]}
                  value=${q}
                  onChange=${(e) => setQ(e.target.value)}
              /></label>
              <div class="chips">
                ${[{ id: 'all', label: 'Alle' }, ...categories].map((c) => html`<button type="button" key=${c.id} class="fchip" aria-pressed=${filter === c.id} onClick=${() => setFilter(c.id)}>${c.label}</button>`)}
              </div>
            </div>
            ${
              list.length
                ? html`<div class="tgrid" data-tour="market">${list.map(entry)}</div>`
                : html`<${Empty} icon="search" title="Nichts gefunden"><p>Versuchen Sie einen anderen Begriff oder reichen Sie Ihr eigenes ein.</p><${Btn} onClick=${() => {
                    setQ('');
                    setFilter('all');
                  }}>Suche zurücksetzen</${Btn}></${Empty}>`
            }`
        : null
    }
  ${open?.kind === 'automations' ? html`<${TemplateDialog} t=${open} onClose=${() => show(null)} />` : null}
  ${
    open &&
    open.kind === 'schemas' &&
    html`<${Dialog} drawer title=${open.name} onClose=${() => show(null)}>
    <div class="cs-form">
      <p class="muted" style=${{ margin: 0 }}>${open.description}</p>
      <div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${catLabel(open.category)} · Version ${open.version} · von ${open.author}${open.adoptions ? ' · in ' + usesLabel(open.adoptions) : ''}</div>
      <table class="gal-fields"><thead><tr><th>Feld</th><th>Typ</th></tr></thead><tbody>${open.fields.map(
        (f) =>
          html`<tr key=${f.key}>
            <td>
              <b>${f.label}</b
              >${f.required ? html`<span class="muted"> *</span>` : null}${f.description ? html`<div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${f.description}</div>` : null}
            </td>
            <td class="muted">${CATALOG_TYPE_LABEL[f.type] ?? f.type}</td>
          </tr>`
      )}</tbody></table>
      <p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)', margin: 0 }}>* Pflichtfeld. Felder können Sie nach dem Übernehmen umbenennen, ergänzen oder löschen. Lizenz: ${CC_BY}.</p>
    </div>
    <div class="btns mk-f">${existing(open) ? html`<a class="btn" href=${BASE + 'schema/' + existing(open).id}>Vorhandenes öffnen</a>` : null}<button class="btn primary" disabled=${busy} onClick=${() => adoptSchema(open)}>${existing(open) ? 'Noch einmal übernehmen' : 'Übernehmen'}</button></div></${Dialog}>`
  }
  ${
    open &&
    open.kind === 'labels' &&
    (() => {
      const st = labelSetState(open, S.tags);
      const has = new Set(st.present.map((l) => labelKey(l.name)));
      return html`<${Dialog} drawer title=${open.name} onClose=${() => show(null)}>
    <div class="cs-form">
      <p class="muted" style=${{ margin: 0 }}>${open.description}</p>
      <div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${catLabel(open.category)} · Version ${open.version} · von ${open.author}${open.adoptions ? ' · in ' + usesLabel(open.adoptions) : ''}</div>
      <div class="lbl-list">${open.labels.map((l) => {
        const exists = has.has(labelKey(l.name));
        return html`<label key=${l.name} class=${'lbl-row' + (exists ? ' have' : '')}
          ><input
            type="checkbox"
            disabled=${exists}
            checked=${exists || pick.includes(l.name)}
            onChange=${() => setPick(pick.includes(l.name) ? pick.filter((x) => x !== l.name) : [...pick, l.name])}
          />
          <div>
            <div style=${{ display: 'flex', alignItems: 'center', gap: 'var(--dv-space-xs)' }}>
              <${Swatch} c=${l.color} />
              <b>${l.name}</b>${exists ? html` <span class="badge b-ok">vorhanden</span>` : null}
            </div>
            <div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>${l.description}</div>
          </div></label
        >`;
      })}</div>
      <p class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)', margin: 0 }}>Die Beschreibung sagt Docuvate, wofür ein Label steht. So kommen erste Vorschläge, bevor Sie Dokumente bestätigt haben. Vorhandene Labels behalten Namen und Farbe. Lizenz: ${CC_BY}.</p>
    </div>
    <div class="btns mk-f">${st.outdated ? html`<button class="btn" disabled=${busy} onClick=${() => adoptLabels(open)}>Auf Version ${open.version} aktualisieren</button>` : null}<button class="btn primary" disabled=${busy || !pick.length} onClick=${() => adoptLabels(open, pick)}>${pick.length ? `${pick.length} Label${pick.length === 1 ? '' : 's'} übernehmen` : 'Alles vorhanden'}</button></div></${Dialog}>`;
    })()
  }
  ${
    submit &&
    market &&
    html`<${SubmitDialog}
      again=${submit.id ? submit : null}
      initialKind=${submit.kind ?? (tab === 'labels' ? 'labels' : 'schema')}
      categories=${market.categories}
      onClose=${(sent) => {
        setSubmit(null);
        if (sent) setSubRefresh((n) => n + 1);
      }}
    />`
  }
  </${Page}>`;
}
