// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Marketplace for schemas and label sets. */
import { Fragment, useEffect, useState } from 'react';

import * as Api from '../api/actions.js';
import { Topbar } from '../components/shell.js';
import { fmtNum } from '../lib/format.js';
import { BASE, Icon, Swatch, html } from '../lib/html.js';
import { nav, queryParam } from '../lib/router.js';
import { useApp } from '../state/context.js';
import { sf } from '../state/fieldTypes.js';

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
  pending: ['In Prüfung', 'b-warn'],
  published: ['Veröffentlicht', 'b-ok'],
  merged: ['Übernommen', 'b-ok'],
  rejected: ['Abgelehnt', 'b-err'],
};

const CC_BY = html`<a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noreferrer">CC BY 4.0</a>`;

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

export function SubmitDialog({ onClose, initialKind = 'schema', initialSchemaId, categories }) {
  const { S, A } = useApp();
  const myLabels = S.tags.filter((t) => !t.isInbox);
  const [kind, setKind] = useState(initialKind);
  const [schemaId, setSchemaId] = useState(
    initialSchemaId || S.schemas.find((x) => x.fields.length)?.id || ''
  );
  const [labelIds, setLabelIds] = useState([]);
  const [setName, setSetName] = useState('');
  const [setDesc, setSetDesc] = useState('');
  const [category, setCategory] = useState(categories[0]?.id || 'privat');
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
  return html`<div class="scrim" onMouseDown=${(e) => e.target === e.currentTarget && onClose(false)}><div class="palette" role="dialog" aria-modal="true" aria-label="Für den Marktplatz einreichen" style=${{ padding: 16, maxWidth: 540 }}>
    <div style=${{ display: 'flex', alignItems: 'center', marginBottom: 12 }}><b style=${{ fontSize: 15 }}>Für den Marktplatz einreichen</b><button class="icon-btn" style=${{ marginLeft: 'auto' }} onClick=${() => onClose(false)} aria-label="Schließen"><${Icon} n="x" /></button></div>
    <div class="cs-form">
      <div class="seg" role="group" aria-label="Art">${[
        ['schema', 'Schema'],
        ['labels', 'Label-Set'],
      ].map(
        ([k, l]) =>
          html`<button key=${k} class=${kind === k ? 'on' : ''} aria-pressed=${kind === k} onClick=${() => setKind(k)}>${l}</button>`
      )}</div>
      ${
        kind === 'schema'
          ? html`
        <div class="form-row"><label for="sub-schema">Schema</label><select id="sub-schema" class="input" value=${schemaId} onChange=${(e) => setSchemaId(e.target.value)}>${S.schemas.filter((x) => x.fields.length).map((x) => html`<option key=${x.id} value=${x.id}>${x.name} · ${x.fields.length} Felder</option>`)}</select></div>
        ${replaces ? html`<p class="muted" style=${{ fontSize: 12, margin: 0 }}>Dieses Schema stammt aus dem Marktplatz. Wenn Sie es selbst eingereicht haben, wird daraus eine neue Version.</p>` : null}`
          : html`
        <div class="form-row"><label for="sub-name">Name des Sets</label><input id="sub-name" class="input" maxlength="80" placeholder="z. B. Hundehaltung" value=${setName} onInput=${(e) => setSetName(e.target.value)} /></div>
        <div class="form-row"><label for="sub-desc">Wofür?</label><input id="sub-desc" class="input" maxlength="500" value=${setDesc} onInput=${(e) => setSetDesc(e.target.value)} /></div>
        <div class="form-row"><label>Labels (${labelIds.length})</label><div class="lbl-pick">${myLabels.length ? myLabels.map((t) => html`<label key=${t.id} class="lbl-opt"><input type="checkbox" checked=${labelIds.includes(t.id)} onChange=${() => toggle(t.id)} /><${Swatch} c=${t.color} />${t.name}${t.description ? '' : html`<span class="muted" title="Ohne Beschreibung erkennt Docuvate das Label erst nach ein paar Bestätigungen.">· ohne Beschreibung</span>`}</label>`) : html`<span class="muted">Noch keine Labels angelegt.</span>`}</div></div>`
      }
      <div class="form-row"><label for="sub-cat">Kategorie</label><select id="sub-cat" class="input" value=${category} onChange=${(e) => setCategory(e.target.value)}>${categories.map((c) => html`<option key=${c.id} value=${c.id}>${c.label}</option>`)}</select></div>
      <div class="form-row"><label for="sub-tags">Stichwörter</label><input id="sub-tags" class="input" placeholder="z. B. Steuer, Hund" value=${tags} onInput=${(e) => setTags(e.target.value)} /></div>
      <div class="form-row"><label for="sub-author">Angezeigt als</label><input id="sub-author" class="input" maxlength="80" value=${author} onInput=${(e) => setAuthor(e.target.value)} /></div>
      <div class="form-row"><label for="sub-note">Hinweis für die Prüfung</label><textarea id="sub-note" class="input" rows="3" maxlength="1000" placeholder="Für welche Dokumente ist es gedacht?" value=${note} onInput=${(e) => setNote(e.target.value)}></textarea></div>
      <p class="muted" style=${{ fontSize: 12, margin: 0 }}>Eingereicht werden nur Namen, Beschreibungen, Farben und Felddefinitionen. Dokumente, Beispielwerte und Zuordnungen bleiben in Ihrem Arbeitsbereich. Mit dem Einreichen stellen Sie den Eintrag unter ${CC_BY}.</p>
    </div>
    <div style=${{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}><button class="btn" onClick=${() => onClose(false)}>Abbrechen</button><button class="btn primary" disabled=${busy || !ready} onClick=${send}><${Icon} n="send" s=${14} />Einreichen</button></div>
  </div></div>`;
}

function MySubmissions({ refresh }) {
  const [list, setList] = useState(null);
  useEffect(() => {
    Api.myMarketplaceSubmissions()
      .then(setList)
      .catch(() => setList([]));
  }, [refresh]);
  if (!list?.length) return null;
  return html`<div class="gal-mine"><div class="section-t">Meine Einreichungen</div>
    ${list.map((x) => {
      const [l, b] = SUBMISSION_STATUS[x.status];
      return html`<div key=${x.id} class="gal-sub"><${Icon} n=${x.kind === 'labels' ? 'tags' : x.icon} s=${15} /><span style=${{ fontWeight: 600 }}>${x.name}</span><span class="muted" style=${{ fontSize: 12 }}>${x.kind === 'labels' ? 'Label-Set' : 'Schema'} · ${new Date(x.createdAt).toLocaleDateString('de-DE')}</span><span class=${'badge ' + b} style=${{ marginLeft: 'auto' }}>${l}</span>${x.reviewNote ? html`<div class="muted gal-sub-note">${x.reviewNote}</div>` : null}</div>`;
    })}
  </div>`;
}

export function MarketReview() {
  const { A } = useApp();
  const [list, setList] = useState(null);
  const [cats, setCats] = useState([]);
  const [notes, setNotes] = useState({});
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
  async function decide(x, decision) {
    try {
      await Api.reviewMarketplaceSubmission(x.id, decision, notes[x.id] ?? '');
      A.toast(decision === 'publish' ? `„${x.name}“ ist jetzt im Marktplatz.` : 'Abgelehnt.');
      loadMarketplace(true);
      load();
    } catch (e) {
      A.toast('Nicht gespeichert: ' + e.message);
    }
  }
  if (!list) return html`<p class="muted">Wird geladen …</p>`;
  if (!list.length)
    return html`<div class="empty"><h3>Nichts zu prüfen</h3><p>Neue Einreichungen aus dem Marktplatz erscheinen hier.</p></div>`;
  return html`<div style=${{ display: 'grid', gap: 12 }}>${list.map(
    (x) => html`<div key=${x.id} class="card" style=${{ padding: 14, display: 'grid', gap: 8 }}>
    <div style=${{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><${Icon} n=${x.kind === 'labels' ? 'tags' : x.icon} /><b>${x.name}</b><span class="muted" style=${{ fontSize: 12 }}>${x.kind === 'labels' ? 'Label-Set' : 'Schema'} · ${catLabel(x.category)} · von ${x.authorName || 'ohne Namen'} · ${new Date(x.createdAt).toLocaleDateString('de-DE')}</span>${x.replacesEntryId ? html`<span class="badge b-neutral" style=${{ marginLeft: 'auto' }}>Neue Version</span>` : null}</div>
    ${x.description ? html`<div class="t2" style=${{ fontSize: 13 }}>${x.description}</div>` : null}
    ${x.note ? html`<div class="reason"><${Icon} n="message-square" /><span>${x.note}</span></div>` : null}
    ${
      x.kind === 'labels'
        ? html`<table class="gal-fields"><tbody>${x.labels.map((l) => html`<tr key=${l.name}><td><${Swatch} c=${l.color} /> <b>${l.name}</b>${l.description ? html`<div class="muted" style=${{ fontSize: 12 }}>${l.description}</div>` : html`<div class="muted" style=${{ fontSize: 12 }}>ohne Beschreibung</div>`}</td></tr>`)}</tbody></table>`
        : html`<table class="gal-fields"><tbody>${x.fields.map((f) => html`<tr key=${f.key}><td><b>${f.label}</b>${f.required ? ' *' : ''}<span class="muted"> · ${f.key}</span>${f.description ? html`<div class="muted" style=${{ fontSize: 12 }}>${f.description}</div>` : null}</td><td class="muted">${CATALOG_TYPE_LABEL[f.type] ?? f.type}</td></tr>`)}</tbody></table>`
    }
    <input class="input" placeholder="Notiz an die einreichende Person (optional)" value=${notes[x.id] ?? ''} onInput=${(e) => setNotes({ ...notes, [x.id]: e.target.value })} />
    <div style=${{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><button class="btn" onClick=${() => decide(x, 'reject')}>Ablehnen</button><button class="btn primary" onClick=${() => decide(x, 'publish')}><${Icon} n="check" s=${14} />Veröffentlichen</button></div>
  </div>`
  )}</div>`;
}

export function Marketplace({ tab: initialTab = 'schemas' }) {
  const { S, A } = useApp();
  const [market, setMarket] = useState(null);
  const [tab, setTab] = useState(initialTab);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [pick, setPick] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [submit, setSubmit] = useState(false);
  const [subRefresh, setSubRefresh] = useState(0);
  useEffect(() => {
    loadMarketplace(true)
      .then((m) => {
        setMarket(m);
        const want = queryParam('schema') || queryParam('labels');
        if (want) {
          const t = queryParam('labels') ? 'labels' : 'schemas';
          setTab(t);
          const e = (t === 'labels' ? m.labelSets : m.schemas).find((x) => x.id === want);
          if (e) show(e, t);
        }
      })
      .catch((e) => setError(e.message));
  }, []);
  const show = (e, t = tab) => {
    setOpen(e ? { ...e, kind: t } : null);
    if (e && t === 'labels') setPick(labelSetState(e, S.tags).missing.map((l) => l.name));
    history.replaceState(
      null,
      '',
      BASE +
        'marketplace' +
        (t === 'labels' ? '/labels' : '') +
        (e ? `?${t === 'labels' ? 'labels' : 'schema'}=` + encodeURIComponent(e.id) : '')
    );
  };
  const switchTab = (t) => {
    setTab(t);
    setOpen(null);
    setFilter('all');
    history.replaceState(null, '', BASE + 'marketplace' + (t === 'labels' ? '/labels' : ''));
  };
  const existing = (c) =>
    S.schemas.find((x) => x.catalog?.id === c.id) ??
    S.schemas.find((x) => x.name.trim().toLowerCase() === c.name.toLowerCase());
  const entries = !market ? [] : tab === 'labels' ? market.labelSets : market.schemas;
  const text = (c) =>
    [
      c.name,
      c.description,
      ...c.tags,
      ...(tab === 'labels' ? c.labels.map((l) => l.name) : c.fields.map((f) => f.label)),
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
  const counts = { schemas: market?.schemas.length ?? 0, labels: market?.labelSets.length ?? 0 };
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Marktplatz' }]} />
  <div class="content"><div class="pad">
    <div class="ph"><div><h1>Marktplatz</h1><p>Fertige Schemas und Label-Sets für häufige Dokumente. Übernehmen, anpassen, fertig. Alles landet als Kopie in Ihrem Arbeitsbereich; neue Versionen bietet Docuvate Ihnen an.</p></div>
      <div class="act"><button class="btn" onClick=${() => setSubmit(true)}><${Icon} n="share-2" />Eigenes einreichen</button></div></div>
    <div class="se-tabs gal-tabs" role="tablist">${[
      ['schemas', 'Schemas'],
      ['labels', 'Label-Sets'],
    ].map(
      ([k, l]) =>
        html`<button key=${k} role="tab" aria-selected=${tab === k} class=${'rtab' + (tab === k ? ' on' : '')} onClick=${() => switchTab(k)}>${l}${market ? html` <span class="muted num">${counts[k]}</span>` : null}</button>`
    )}</div>
    <${MySubmissions} refresh=${subRefresh} />
    ${
      error
        ? html`<div class="reason"><${Icon} n="triangle-alert" c="var(--err)" /><span>${error}</span></div>`
        : !market
          ? html`<p class="muted">Wird geladen …</p>`
          : html`
    <div class="gal-filter">
      <div class="search-inline"><${Icon} n="search" s=${14} /><input class="input" type="search" placeholder=${tab === 'labels' ? 'Suchen, z. B. Steuer oder Vermietung' : 'Suchen, z. B. Rechnung oder Zählerstand'} aria-label="Marktplatz durchsuchen" value=${q} onInput=${(e) => setQ(e.target.value)} /></div>
      <div class="chips">${[{ id: 'all', label: 'Alle' }, ...market.categories.filter((c) => entries.some((e) => e.category === c.id))].map((c) => html`<button key=${c.id} class=${'chip' + (filter === c.id ? ' on' : '')} aria-pressed=${filter === c.id} onClick=${() => setFilter(c.id)}>${c.label}</button>`)}</div>
    </div>
    ${
      list.length
        ? html`<div class="sch-list">${list.map((c) => {
            let badge = null;
            if (tab === 'labels') {
              const st = labelSetState(c, S.tags);
              badge = st.outdated
                ? html`<span class="badge b-warn">Update</span>`
                : !st.missing.length
                  ? html`<span class="badge b-ok">Vorhanden</span>`
                  : st.present.length
                    ? html`<span class="badge b-neutral">${st.present.length}/${c.labels.length}</span>`
                    : null;
            } else {
              const have = existing(c);
              badge =
                have?.catalog?.id === c.id && have.catalog.version < c.version
                  ? html`<span class="badge b-warn">Update</span>`
                  : have
                    ? html`<span class="badge b-ok">Vorhanden</span>`
                    : null;
            }
            return html`<button key=${c.id} class="sch gal-card" onClick=${() => show(c)}>
      <div class="top-row"><span class="ic"><${Icon} n=${c.icon} /></span><div style=${{ flex: 1, textAlign: 'left' }}><div style=${{ fontWeight: 650 }}>${c.name}</div><div class="muted" style=${{ fontSize: 12 }}>${catLabel(c.category)} · ${tab === 'labels' ? `${c.labels.length} Labels` : `${c.fields.length} Felder`}${c.source === 'community' ? ' · Community' : ''}</div></div>${badge}</div>
      <div class="t2" style=${{ fontSize: 12.5, textAlign: 'left' }}>${c.description}</div>
      ${tab === 'labels' ? html`<div class="gal-tags">${c.labels.slice(0, 5).map((l) => html`<span key=${l.name} class="chip lbl-chip"><${Swatch} c=${l.color} />${l.name}</span>`)}${c.labels.length > 5 ? html`<span class="muted" style=${{ fontSize: 12 }}>+${c.labels.length - 5}</span>` : null}</div>` : null}
      <div class="gal-tags">${c.tags.map((t) => html`<span key=${t} class="badge b-neutral">${t}</span>`)}${c.adoptions ? html`<span class="muted gal-uses"><${Icon} n="users" s=${12} />${usesLabel(c.adoptions)}</span>` : null}</div>
    </button>`;
          })}</div>`
        : html`<div class="empty"><h3>Nichts gefunden</h3><p>Versuchen Sie einen anderen Begriff oder reichen Sie Ihr eigenes ein.</p></div>`
    }`
    }
  </div></div>
  ${
    open &&
    open.kind === 'schemas' &&
    html`<div class="drawer" role="dialog" aria-label=${open.name}><div class="dh"><${Icon} n=${open.icon} />${open.name}<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${() => show(null)}><${Icon} n="x" /></button></div>
    <div class="db cs-form">
      <p class="muted" style=${{ margin: 0 }}>${open.description}</p>
      <div class="muted" style=${{ fontSize: 12 }}>${catLabel(open.category)} · Version ${open.version} · von ${open.author}${open.adoptions ? ' · in ' + usesLabel(open.adoptions) : ''}</div>
      <table class="gal-fields"><thead><tr><th>Feld</th><th>Typ</th></tr></thead><tbody>${open.fields.map((f) => html`<tr key=${f.key}><td><b>${f.label}</b>${f.required ? html`<span class="muted"> *</span>` : null}${f.description ? html`<div class="muted" style=${{ fontSize: 12 }}>${f.description}</div>` : null}</td><td class="muted">${CATALOG_TYPE_LABEL[f.type] ?? f.type}</td></tr>`)}</tbody></table>
      <p class="muted" style=${{ fontSize: 12, margin: 0 }}>* Pflichtfeld. Felder können Sie nach dem Übernehmen umbenennen, ergänzen oder löschen. Lizenz: ${CC_BY}.</p>
    </div>
    <div class="df">${existing(open) ? html`<a class="btn" href=${BASE + 'schema/' + existing(open).id}>Vorhandenes öffnen</a>` : null}<button class="btn primary" disabled=${busy} onClick=${() => adoptSchema(open)}>${existing(open) ? 'Noch einmal übernehmen' : 'Übernehmen'}</button></div>
  </div>`
  }
  ${
    open &&
    open.kind === 'labels' &&
    (() => {
      const st = labelSetState(open, S.tags);
      const has = new Set(st.present.map((l) => labelKey(l.name)));
      return html`<div class="drawer" role="dialog" aria-label=${open.name}><div class="dh"><${Icon} n=${open.icon} />${open.name}<button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${() => show(null)}><${Icon} n="x" /></button></div>
    <div class="db cs-form">
      <p class="muted" style=${{ margin: 0 }}>${open.description}</p>
      <div class="muted" style=${{ fontSize: 12 }}>${catLabel(open.category)} · Version ${open.version} · von ${open.author}${open.adoptions ? ' · in ' + usesLabel(open.adoptions) : ''}</div>
      <div class="lbl-list">${open.labels.map((l) => {
        const exists = has.has(labelKey(l.name));
        return html`<label key=${l.name} class=${'lbl-row' + (exists ? ' have' : '')}><input type="checkbox" disabled=${exists} checked=${exists || pick.includes(l.name)} onChange=${() => setPick(pick.includes(l.name) ? pick.filter((x) => x !== l.name) : [...pick, l.name])} /><div><div><${Swatch} c=${l.color} /> <b>${l.name}</b>${exists ? html` <span class="badge b-ok">vorhanden</span>` : null}</div><div class="muted" style=${{ fontSize: 12 }}>${l.description}</div></div></label>`;
      })}</div>
      <p class="muted" style=${{ fontSize: 12, margin: 0 }}>Die Beschreibung sagt Docuvate, wofür ein Label steht. So kommen erste Vorschläge, bevor Sie Dokumente bestätigt haben. Vorhandene Labels behalten Namen und Farbe. Lizenz: ${CC_BY}.</p>
    </div>
    <div class="df">${st.outdated ? html`<button class="btn" disabled=${busy} onClick=${() => adoptLabels(open)}>Auf Version ${open.version} aktualisieren</button>` : null}<button class="btn primary" disabled=${busy || !pick.length} onClick=${() => adoptLabels(open, pick)}>${pick.length ? `${pick.length} Label${pick.length === 1 ? '' : 's'} übernehmen` : 'Alles vorhanden'}</button></div>
  </div>`;
    })()
  }
  ${
    submit &&
    market &&
    html`<${SubmitDialog} initialKind=${tab === 'labels' ? 'labels' : 'schema'} categories=${market.categories} onClose=${(
      sent
    ) => {
      setSubmit(false);
      if (sent) setSubRefresh((n) => n + 1);
    }} />`
  }
  </${Fragment}>`;
}
