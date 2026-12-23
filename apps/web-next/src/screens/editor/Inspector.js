// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Editor inspector panel. */
import { useEffect, useState } from 'react';

import { ValState, confTone, fmtVal } from '../../components/ui.js';
import { pct } from '../../lib/format.js';
import { BASE, Icon, html } from '../../lib/html.js';
import { readValue, fieldText } from '../../lib/values.js';
import { useApp } from '../../state/context.js';
import { folderPath, folderTree, needsLook } from '../../state/model.js';
import { LABELS, SCHEMAS } from '../../state/workspace.js';
import { TYPE_COLOR, TYPE_NAME } from './types.js';

export function Inspector({ doc, o, field, cell, expert, onBack, onChange, onCell, onDelete }) {
  const { S, A } = useApp();
  const [val, setVal] = useState('');
  const [error, setError] = useState(null);
  useEffect(() => {
    setVal(field ? fieldText(field) : '');
    setError(null);
  }, [field?.key, field?.raw]);
  const schema = SCHEMAS.find((x) => x.id === doc.schema);
  if (!o)
    return html`<div class="pane-h">Dokument</div>
      <div style=${{ padding: 12 }}>
        <dl class="kv">
          <dt>Titel</dt>
          <dd>
            <input
              key=${'t' + doc.title}
              class="input"
              aria-label="Titel"
              defaultValue=${doc.title}
              onBlur=${(e) => e.target.value.trim() && e.target.value !== doc.title && A.updateDoc(doc.id, { title: e.target.value.trim() })}
            />
          </dd>
          <dt>Datum</dt>
          <dd>
            <input
              key=${'d' + doc.date}
              class="input"
              type="date"
              aria-label="Datum"
              defaultValue=${doc.date}
              onChange=${(e) => A.updateDoc(doc.id, { documentDate: e.target.value || null })}
            />
          </dd>
          <dt>Ordner</dt>
          <dd>
            <select
              class="input"
              aria-label="Ordner"
              value=${doc.folder}
              onChange=${(e) => A.moveDocs([doc.id], e.target.value)}
            >
              <option value="all">Kein Ordner</option>
              ${folderTree(S).map((f) => html`<option key=${f.id} value=${f.id}>${folderPath(S, f.id)}</option>`)}
            </select>
          </dd>
          <dt>Labels</dt>
          <dd>
            ${doc.labels.map(
              (l) =>
                html`<span key=${l} class="chip" style=${{ marginRight: 4 }}
                  >${l}<button
                    aria-label=${'Label entfernen: ' + l}
                    style=${{ border: 0, background: 'none', color: 'inherit', padding: 0, marginLeft: 2 }}
                    onClick=${() =>
                      A.setLabels(
                        doc.id,
                        doc.labels.filter((x) => x !== l)
                      )}
                  >
                    ×
                  </button></span
                >`
            )}
            <select
              class="input"
              style=${{ width: 'auto', height: 24 }}
              aria-label="Label hinzufügen"
              value=""
              onChange=${(e) => e.target.value && A.setLabels(doc.id, [...doc.labels, e.target.value])}
            >
              <option value="">+</option>
              ${LABELS.filter((l) => !doc.labels.includes(l)).map((l) => html`<option key=${l} value=${l}>${l}</option>`)}
            </select>
          </dd>
          <dt>Schema</dt>
          <dd>
            ${
              schema
                ? html`<a href=${BASE + 'schema/' + schema.id}>${schema.name}</a
                    >${schema.assign.labels.length ? html` <span class="muted" style=${{ fontSize: 12 }}>über Label „${schema.assign.labels[0]}“</span>` : null}`
                : html`<select
                    class="input"
                    onChange=${(e) => e.target.value && A.setSchema(doc.id, e.target.value)}
                  >
                    <option value="">Schema zuordnen …</option>
                    ${SCHEMAS.filter((x) => x.active).map((x) => html`<option key=${x.id} value=${x.id}>${x.name}</option>`)}
                  </select>`
            }
          </dd>
        </dl>
        <div class="section-t">Veröffentlichte Fassungen</div>
        ${schema ? html`<a class="btn sm" href=${BASE + 'data/' + schema.id}>Daten und Fassungen ansehen</a>` : html`<p class="muted" style=${{ fontSize: 12 }}>Fassungen gibt es für Dokumente mit Schema.</p>`}
        ${expert ? html`<p class="muted" style=${{ fontSize: 12, marginTop: 14 }}>Wählen Sie ein Objekt im Dokument, um seine Eigenschaften zu sehen.</p>` : null}
      </div>`;
  const head = html`<div class="pane-h">
    <button
      class="icon-btn"
      style=${{ marginLeft: -6 }}
      aria-label="Zurück zu allen Werten"
      title="Alle Werte"
      onClick=${onBack}
    >
      <${Icon} n="arrow-left" s=${14} /></button
    ><span class="state-dot" style=${{ background: TYPE_COLOR[o.type], borderRadius: 2 }}></span
    >${TYPE_NAME[o.type]}<span class="r muted" style=${{ fontWeight: 400, fontSize: 12 }}
      >${o.pending ? 'noch nicht gespeichert' : o.virtual ? '' : o.manual ? 'manuell' : 'erkannt'}</span
    >
  </div>`;
  const remove =
    expert && onDelete
      ? html`<button class="btn sm danger" style=${{ marginTop: 8, justifySelf: 'start' }} onClick=${onDelete}><${Icon} n="trash-2" s=${14} />${TYPE_NAME[o.type]} löschen</button>`
      : null;
  const geom =
    !expert || o.virtual
      ? null
      : html`<div class="section-t">Geometrie</div><dl class="kv num"><dt>Seite</dt><dd>${o.page}</dd><dt>Position</dt><dd>x ${pct(o.x)} · y ${pct(o.y)}</dd><dt>Größe</dt><dd>${pct(o.w)} × ${pct(o.h)}</dd></dl>${remove}`;
  if (o.type === 'field') {
    if (!field)
      return html`${head}<div style=${{ padding: 12 }}><div class="form-row"><label for="insp-fieldkey">Feld</label><select id="insp-fieldkey" class="input" value="" onChange=${(e) => e.target.value && onChange({ key: e.target.value, apiKey: undefined, label: schema?.fields.find((x) => x.key === e.target.value)?.name })}><option value="">Feld wählen …</option>${(schema?.fields || []).map((x) => html`<option key=${x.key} value=${x.key}>${x.name}</option>`)}</select></div>
      ${schema ? html`<p class="muted" style=${{ fontSize: 12 }}>Der Text im Bereich wird zum Wert des Feldes; die Markierung lernt Docuvate als Beispiel.</p>` : html`<p class="muted" style=${{ fontSize: 12 }}>Ordnen Sie zuerst ein Schema zu.</p>`}${geom}</div>`;
    const done = ['confirmed', 'corrected'].includes(field.st);
    return html`${head}
      <div style=${{ padding: 12, display: 'grid', gap: 10 }}>
        <div>
          <div class="muted" style=${{ fontSize: 12 }}>${field.label}</div>
          <div style=${{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <${ValState} st=${field.st} conf=${field.conf} /><b
              >${{ confirmed: 'Bestätigt', corrected: 'Manuell korrigiert', missing: field.notPresent ? 'Nicht vorhanden (bestätigt)' : 'Nicht gefunden', extracted: field.bad ? 'Passt nicht zum Feld' : needsLook(field) ? 'Unsicher' : 'Erkannt' }[field.st]}</b
            >${field.st === 'extracted' ? html`<span class=${'badge ' + confTone(field.conf)}>${pct(field.conf)}</span>` : null}
          </div>
        </div>
        <form
          onSubmit=${(e) => {
            e.preventDefault();
            const r = readValue(field.type, val, field.cur);
            if (r.error) setError(r.error);
            else A.decide(doc.id, field.key, 'correct', r.text);
          }}
        >
          <label class="muted" style=${{ fontSize: 12 }} for="insp-value">Wert</label>
          <div style=${{ display: 'flex', gap: 6, marginTop: 3 }}>
            <input
              id="insp-value"
              class="input"
              aria-invalid=${!!error}
              value=${val}
              onInput=${(e) => {
                setVal(e.target.value);
                setError(null);
              }}
            /><button class="btn" type="submit">Speichern</button>
          </div>
          ${error ? html`<small class="err" role="alert">${error}</small>` : null}
        </form>
        <div style=${{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            class="btn primary sm"
            disabled=${done || field.value == null || field.bad}
            onClick=${() => A.decide(doc.id, field.key, 'confirm')}
          >
            <${Icon} n="check" s=${14} />Bestätigen</button
          ><button class="btn sm" onClick=${() => A.decide(doc.id, field.key, 'absent')}>
            Nicht vorhanden</button
          >${done ? html`<button class="btn sm ghost" onClick=${() => A.decide(doc.id, field.key, 'reopen')}>Wieder öffnen</button>` : null}
        </div>
        <div>
          <div class="section-t" style=${{ marginTop: 0 }}>Beleg</div>
          <div class="crop">
            ${field.value == null ? html`<span style=${{ color: 'var(--page-muted)' }}>Keine Fundstelle. Sie können den Wert oben eintragen${expert ? ' oder die Stelle mit „Neu markieren“ zeigen' : ''}.</span>` : html`<mark>${field.raw ?? fmtVal(field)}</mark>`}
          </div>
          ${o.virtual || field.st === 'missing' ? null : html`<div class="muted" style=${{ fontSize: 12, marginTop: 4 }}>Seite ${o.page} · Konfidenz ${pct(field.conf)}</div>`}
        </div>
        ${geom}
      </div>`;
  }
  if (o.type === 'table') {
    const ncols = o.cols.length + 1,
      nrows = o.rows.length + 1;
    const grid = o.grid ?? [o.head ?? [], ...(o.cells ?? [])];
    if (cell) {
      const txt = grid[cell.r]?.[cell.c] ?? '';
      const role = (o.roles || {})[cell.r] || 'data';
      return html`${head}<div style=${{ padding: 12, display: 'grid', gap: 8 }}><b>Zelle Zeile ${cell.r + 1}, Spalte ${cell.c + 1}</b>
        <div class="form-row"><label for="insp-cell">Inhalt</label><input id="insp-cell" key=${o.id + cell.r + ':' + cell.c + txt} class="input" defaultValue=${txt} onBlur=${(e) => e.target.value !== txt && onCell(cell.r, cell.c, e.target.value)} onKeyDown=${(e) => e.key === 'Enter' && e.target.blur()} /></div>
        <div class="form-row"><label for="insp-role">Zeilenrolle</label><select id="insp-role" class="input" value=${role} onChange=${(e) => onChange({ roles: { ...(o.roles || {}), [cell.r]: e.target.value } })}><option value="header">Kopf</option><option value="data">Daten</option><option value="section">Abschnitt</option><option value="total">Summe</option></select></div>${remove}</div>`;
    }
    return html`${head}<div style=${{ padding: 12 }}>
      <div class="form-row"><label>Art</label><span>${o.semantic ?? 'Tabelle'}</span></div>
      <div class="form-row"><label>Struktur</label><span class="num">${nrows} Zeilen × ${ncols} Spalten${(o.merges || []).length ? ` · ${o.merges.length} verbunden` : ''}</span></div>
      ${grid.some((r) => r.some((c) => c)) ? null : html`<p class="muted" style=${{ fontSize: 12 }}>Noch keine Zellinhalte. „Im Bereich erkennen“ schlägt Grenzen aus dem Text vor; Sie können sie auch selbst setzen.</p>`}
      <p class="muted" style=${{ fontSize: 12 }}>Klicken Sie in eine Zelle, um sie zu bearbeiten. Grenzen gehören nur zu dieser Tabelle.</p>
      ${geom}</div>`;
  }
  if (o.type === 'image')
    return html`${head}<div style=${{ padding: 12 }}><dl class="kv"><dt>Art</dt><dd>${o.meta?.kind ?? 'Bild'}</dd></dl>${geom}</div>`;
  if (o.type === 'heading')
    return html`${head}<div style=${{ padding: 12 }}><div class="form-row"><label>Text</label><span>${o.label}</span></div><div class="form-row"><label>Ebene</label><div class="seg">${[1, 2, 3].map((l) => html`<button key=${l} class=${(o.level ?? 2) === l ? 'on' : ''} onClick=${() => onChange({ level: l })}>H${l}</button>`)}</div></div>${geom}</div>`;
  return html`${head}<div style=${{ padding: 12 }}><div class="form-row"><label>Text</label><div class="crop" style=${{ whiteSpace: 'pre-wrap' }}>${o.text || '—'}</div></div>${geom}</div>`;
}
