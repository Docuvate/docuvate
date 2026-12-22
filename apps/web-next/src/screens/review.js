// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Value review, duplicates, labels. */
import { Fragment, useEffect, useMemo, useState } from 'react';

import { Topbar } from '../components/shell.js';
import { confTone, fmtVal } from '../components/ui.js';
import { fmtDate, pct } from '../lib/format.js';
import { useGrowing } from '../lib/growing.js';
import { BASE, Icon, Swatch, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import { useApp } from '../state/context.js';
import { typeOf } from '../state/fieldTypes.js';
import { SCHEMAS } from '../state/workspace.js';
import { PageWait, useDocumentSource } from './editor/Editor.js';

/* ---------- review workspace ---------- */
export function Review({ sub }) {
  const { S, A } = useApp();
  const queue = useMemo(() => S.reviewQueue, [S.reviewQueue]);
  const startId = sub ? sub.replace('~', ':') : null;
  const [idx, setIdx] = useState(() =>
    Math.max(
      0,
      queue.findIndex((x) => x.id === startId)
    )
  );
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const item = queue[idx];
  const docById = useMemo(() => new Map(S.docs.map((d) => [d.id, d])), [S.docs]);
  const [shown, onScroll] = useGrowing(queue.length, '');
  const doc = item && docById.get(item.docId);
  const fl = doc && doc.fields.find((x) => x.key === item.key);
  const done = (it) => {
    const v = docById.get(it.docId).fields.find((x) => x.key === it.key);
    return (
      ['confirmed', 'corrected', 'rejected'].includes(v.st) || (v.st === 'missing' && v.notPresent)
    );
  };
  const nextOpen = (from) => {
    for (let k = 1; k <= queue.length; k++) {
      const j = (from + k) % queue.length;
      if (!done(queue[j])) return j;
    }
    return from;
  };
  const decide = (kind, value) => {
    A.decide(item.docId, item.key, kind, value);
    setEditing(false);
    setIdx(nextOpen(idx));
  };
  useEffect(() => {
    function onKey(e) {
      if (!item || e.target.closest('input,textarea,select') || e.metaKey || e.ctrlKey) return;
      const k = e.key.toLowerCase();
      if (k === 'enter' || k === 'a') {
        if (fl.value != null) decide('confirm');
        e.preventDefault();
      } else if (k === 'e') {
        setDraft(fl.value ?? '');
        setEditing(true);
        e.preventDefault();
      } else if (k === 'x') {
        decide('reject');
        e.preventDefault();
      } else if (k === 'n') {
        decide('absent');
        e.preventDefault();
      } else if (k === 'j' || k === 'arrowdown') {
        setIdx(Math.min(idx + 1, queue.length - 1));
        setEditing(false);
      } else if (k === 'k' || k === 'arrowup') {
        setIdx(Math.max(idx - 1, 0));
        setEditing(false);
      } else if (k === 's') {
        setIdx(nextOpen(idx));
        setEditing(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const left = queue.filter((x) => !done(x)).length;
  if (!item && S.loading)
    return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Eingang', href: BASE + 'inbox' }, { t: 'Werte prüfen' }]} /><div class="content"><div class="empty"><h3>Weitere Dokumente werden geladen</h3><p>Bisher ist nichts offen.</p></div></div></${Fragment}>`;
  if (!item)
    return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Eingang', href: BASE + 'inbox' }, { t: 'Werte prüfen' }]} /><div class="content"><div class="empty"><div class="ico"><${Icon} n="check-check" s=${22} /></div><h3>Alles geprüft</h3><p>Es gibt keine unsicheren oder fehlenden Werte.</p><button class="btn" onClick=${() => nav('inbox')}>Zum Eingang</button></div></div></${Fragment}>`;
  const reason =
    fl.st === 'missing'
      ? 'Pflichtfeld laut Schema, im Dokument nicht gefunden.'
      : fl.alt
        ? `Zwei plausible Kandidaten; der zweite liegt ${pct(fl.alt[0].c)} dahinter.`
        : `Konfidenz ${pct(fl.conf)} liegt unter der Schwelle des Schemas (85 %).`;
  const schemaField = SCHEMAS.find((s) => s.id === doc.schema)?.fields.find((x) => x.id === fl.key);
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Eingang', href: BASE + 'inbox' }, { t: `Werte prüfen: ${left} offen` }]} />
  <div class="content" style=${{ overflow: 'hidden' }}><div class="rv">
    <nav class="queue" aria-label="Prüfwarteschlange" onScroll=${onScroll}>${queue.slice(0, Math.max(shown, idx + 50)).map((it, k) => {
      const d = docById.get(it.docId);
      const v = d.fields.find((x) => x.key === it.key);
      return html`<button key=${it.id} class=${'qi' + (k === idx ? ' on' : '') + (done(it) ? ' done' : '')} onClick=${() => {
        setIdx(k);
        setEditing(false);
      }}><${Icon} n=${done(it) ? 'circle-check' : v.st === 'missing' ? 'circle-dashed' : 'circle-help'} c=${done(it) ? 'var(--ok)' : 'var(--accent-h)'} /><span style=${{ fontWeight: 600 }}>${v.label}</span><span></span><span class="muted" style=${{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>${d.title}</span></button>`;
    })}</nav>
    <div class="viewer" style=${{ padding: 18 }}><${MiniPage} doc=${doc} highlight=${fl.key} /></div>
    <section class="decide" aria-label="Entscheidung">
      <div><div class="muted" style=${{ fontSize: 12 }}>${doc.title} · ${SCHEMAS.find((s) => s.id === doc.schema)?.name}</div>
        <div style=${{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}><b style=${{ fontSize: 15 }}>${fl.label}</b>${schemaField?.required ? html`<span class="badge b-neutral">Pflicht</span>` : html`<span class="badge b-neutral">Optional</span>`}<span class="muted" style=${{ marginLeft: 'auto' }}>${typeOf(schemaField?.type).label}</span></div></div>
      <div class="reason"><${Icon} n="circle-alert" c="var(--warn)" /><span>${reason}</span></div>
      ${
        editing
          ? html`<form onSubmit=${(e) => {
              e.preventDefault();
              decide('correct', draft);
            }}><label class="muted" style=${{ fontSize: 12 }} for="rv-in">Richtiger Wert</label><input id="rv-in" class="input" style=${{ height: 34, fontSize: 15, marginTop: 4 }} value=${draft} onInput=${(e) => setDraft(e.target.value)} autoFocus onKeyDown=${(e) => e.key === 'Escape' && setEditing(false)} /><div style=${{ display: 'flex', gap: 6, marginTop: 8 }}><button class="btn primary" type="submit">Korrektur speichern</button><button class="btn ghost" type="button" onClick=${() => setEditing(false)}>Abbrechen</button></div></form>`
          : html`<div><div class="muted" style=${{ fontSize: 12 }}>Vorschlag</div><div class="bigval num">${fmtVal(fl)}</div>${fl.st !== 'missing' && html`<span class=${'badge ' + confTone(fl.conf)}>Konfidenz ${pct(fl.conf)}</span>`}</div>`
      }
      ${fl.st !== 'missing' && fl.raw ? html`<div><div class="section-t" style=${{ marginTop: 0 }}>Im Dokument gelesen</div><div class="crop"><mark>${fl.raw}</mark></div></div>` : null}
      ${fl.alt ? html`<div><div class="section-t" style=${{ marginTop: 0 }}>Andere Kandidaten</div>${fl.alt.map((a) => html`<button key=${a.v} class="cand" onClick=${() => decide('correct', a.v)}><b class="num">${fmtVal({ ...fl, value: a.v })}</b><span class="muted" style=${{ fontSize: 12 }}>${a.why}</span><span class="c num">${pct(a.c)}</span></button>`)}</div>` : null}
      <div class="actions">
        <button class="btn primary" disabled=${fl.value == null} onClick=${() => decide('confirm')}><${Icon} n="check" />Bestätigen<kbd class="kbd">Enter</kbd></button>
        <button class="btn" onClick=${() => {
          setDraft(fl.value ?? '');
          setEditing(true);
        }}><${Icon} n="pencil" />Korrigieren<kbd class="kbd">E</kbd></button>
        <button class="btn" disabled=${fl.value == null} onClick=${() => decide('reject')}><${Icon} n="circle-slash" />Verwerfen<kbd class="kbd">X</kbd></button>
        <button class="btn" onClick=${() => decide('absent')}><${Icon} n="circle-off" />Nicht vorhanden<kbd class="kbd">N</kbd></button>
        <button class="btn ghost" onClick=${() => setIdx(nextOpen(idx))}><${Icon} n="skip-forward" />Überspringen<kbd class="kbd">S</kbd></button>
        <a class="btn ghost" href=${BASE + 'doc/' + doc.id + '/' + fl.key}><${Icon} n="square-pen" />Im Editor öffnen</a>
      </div>
      <div class="muted" style=${{ fontSize: 12, display: 'flex', justifyContent: 'space-between' }}><span>J/K oder ↑↓: vorheriger/nächster</span><span class="num">${idx + 1} / ${queue.length}</span></div>
      ${(() => {
        const safe = S.docs.flatMap((d) =>
          d.fields.filter((x) => x.st === 'extracted' && x.conf >= 0.9).map((x) => [d.id, x.key])
        );
        return safe.length
          ? html`<div class="panel" style=${{ padding: 10 }}><div style=${{ fontWeight: 600 }}>${safe.length === 1 ? 'Ein Wert' : safe.length + ' Werte'} über 90 % Konfidenz</div><div class="muted" style=${{ fontSize: 12, margin: '2px 0 8px' }}>Die Schwelle ist je Feld im Schema kalibriert. Nur diese dürfen gesammelt bestätigt werden.</div><button class="btn sm" onClick=${() => A.confirmSafe(safe)}><${Icon} n="check-check" s=${14} />Gesammelt bestätigen</button></div>`
          : null;
      })()}
    </section>
  </div></div></${Fragment}>`;
}

/* The real page that holds a field value, with the value outlined. */
export function MiniPage({ doc, highlight }) {
  const [pg, setPg] = useState(1);
  const src = useDocumentSource(doc, pg);
  const box = src.objs.find((o) => o.type === 'field' && o.key === highlight);
  useEffect(() => {
    if (box && box.page !== pg) setPg(box.page);
  }, [box?.page]);
  return html`<div class="sheet" style=${{ width: 560, height: 560 * (src.img?.ratio || 1.414) }}>
    ${src.img ? html`<img class="pg-img" src=${src.img.src} alt=${'Seite ' + pg} draggable="false" />` : html`<${PageWait} doc=${doc} status=${src.status} />`}
    ${box && box.page === pg ? html`<div class="ann sel" style=${{ left: box.x * 100 + '%', top: box.y * 100 + '%', width: box.w * 100 + '%', height: box.h * 100 + '%', borderColor: 'var(--a-field)', background: 'rgba(214,122,80,.18)' }}></div>` : null}
  </div>`;
}

export function Duplicates() {
  const { S, A } = useApp();
  const [busy, setBusy] = useState(null);
  const run = async (setId, action) => {
    setBusy(setId);
    await A.resolveDup(setId, action);
    setBusy(null);
  };
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Duplikate' }]} /><div class="content"><div class="pad">
    <div class="ph"><div><h1>Duplikate</h1><p>Dokumente mit nahezu gleichem Inhalt oder gleicher Datei. Archivieren behält das neueste Dokument; nichts wird gelöscht.</p></div></div>
    ${
      S.dupSets.length
        ? S.dupSets.map(
            (
              set
            ) => html`<section key=${set.setId} class="panel" style=${{ marginBottom: 12 }}><div class="panel-h"><${Icon} n="copy" />${set.documents.length} Dokumente<span class="r"><span class="badge b-neutral">Ähnlichkeit ${set.similarityPercent} %</span></span></div>
      <div style=${{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(set.documents.length, 3)}, 1fr)`, gap: 1, background: 'var(--border-soft)' }}>${set.documents.map(
        (m) => {
          const d = S.docs.find((x) => x.id === m.documentId);
          return html`<div key=${m.documentId} style=${{ background: 'var(--surface)', padding: 12 }}><a href=${BASE + 'doc/' + m.documentId} style=${{ fontWeight: 600, color: 'var(--text)' }}>${m.title || m.filename}</a><div class="muted">${m.filename}</div><div class="muted num" style=${{ fontSize: 12 }}>Importiert ${fmtDate(m.createdAt.slice(0, 10))}${d?.size ? ' · ' + d.size : ''}</div></div>`;
        }
      )}</div>
      <div style=${{ display: 'flex', gap: 6, padding: 10 }}><button class="btn primary" disabled=${busy === set.setId} onClick=${() => run(set.setId, 'archive')}>Neuestes behalten, andere archivieren</button><button class="btn" disabled=${busy === set.setId} onClick=${() => run(set.setId, 'dismiss')}>Kein Duplikat</button></div></section>`
          )
        : html`<div class="empty"><div class="ico"><${Icon} n="copy-check" s=${22} /></div><h3>Keine offenen Duplikate</h3><p>Neue Verdachtsfälle erscheinen hier und im Eingang.</p></div>`
    }
  </div></div></${Fragment}>`;
}

export function LabelsScreen() {
  const { S, A } = useApp();
  const [name, setName] = useState(null);
  const tags = S.tags.filter((t) => !t.isInbox);
  const saveDesc = (t, v) => {
    if (v.trim() !== (t.description || '')) A.updateLabel(t.id, { description: v.trim() });
  };
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Labels' }]} /><div class="content"><div class="pad">
    <div class="ph"><div><h1>Labels</h1><p>Labels ordnen Dokumente und können Schemas zuweisen. Die Beschreibung sagt Docuvate, wofür ein Label steht; danach lernt es aus Ihren Bestätigungen.</p></div><div class="act"><a class="btn" href=${BASE + 'marketplace/labels'}><${Icon} n="store" />Label-Sets</a>${
      name === null
        ? html`<button class="btn" onClick=${() => setName('')}><${Icon} n="plus" />Label</button>`
        : html`<form style=${{ display: 'flex', gap: 6 }} onSubmit=${async (e) => {
            e.preventDefault();
            if (name.trim()) await A.createLabel(name.trim());
            setName(null);
          }}><input class="input" autoFocus aria-label="Name des neuen Labels" placeholder="Name" value=${name} onInput=${(e) => setName(e.target.value)} onKeyDown=${(e) => e.key === 'Escape' && setName(null)} /><button class="btn primary">Anlegen</button></form>`
    }</div></div>
    ${
      tags.length
        ? html`<section class="panel"><table class="grid"><thead><tr><th>Label</th><th>Bedeutung</th><th class="r">Dokumente</th><th>Weist Schema zu</th></tr></thead><tbody>
      ${tags.map((t) => {
        const sch = S.schemas.find((x) => x.assign.labels.includes(t.name));
        return html`<tr key=${t.id}><td style=${{ whiteSpace: 'nowrap' }}><span class="chip lbl-chip"><${Swatch} c=${t.color} />${t.name}</span></td>
        <td><input class="input lbl-desc" aria-label=${'Bedeutung von ' + t.name} placeholder="Wofür steht das Label? z. B. Rechnungen von Handwerkern" maxlength="500" defaultValue=${t.description || ''} key=${t.id + (t.description || '')} onBlur=${(e) => saveDesc(t, e.target.value)} onKeyDown=${(
          e
        ) => {
          if (e.key === 'Enter') e.target.blur();
        }} /></td>
        <td class="r num">${S.docs.filter((d) => d.labels.includes(t.name)).length}</td><td>${sch ? html`<a href=${BASE + 'schema/' + sch.id}>${sch.name}</a>` : html`<span class="muted">—</span>`}</td></tr>`;
      })}
    </tbody></table></section>`
        : html`<div class="empty"><div class="ico"><${Icon} n="tags" s=${22} /></div><h3>Noch keine Labels</h3><p>Übernehmen Sie ein fertiges Label-Set, legen Sie ein Label an oder bestätigen Sie Vorschläge im Eingang.</p><a class="btn primary" href=${BASE + 'marketplace/labels'}><${Icon} n="store" />Label-Sets ansehen</a></div>`
    }</div></div></${Fragment}>`;
}
