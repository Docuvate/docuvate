// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Editor inspector panel. */
import { useEffect, useState } from 'react';

import { DateField } from '../../components/dateField.js';
import { Badge, Btn, IconBtn, Seg } from '../../components/kit.js';
import { PaneSection, Props } from '../../components/parts.js';
import { Select } from '../../components/select.js';
import { FieldState, confTone, fmtVal } from '../../components/ui.js';
import { pct } from '../../lib/format.js';
import { BASE, html } from '../../lib/html.js';
import { fieldText, parseDate, readValue, showDate } from '../../lib/values.js';
import { useApp } from '../../state/context.js';
import { folderPath, needsLook, targets } from '../../state/model.js';
import { SCHEMAS } from '../../state/workspace.js';
import { LabelChips, LabelField, SchemaField } from './fields.js';
import { TYPE_COLOR, TYPE_NAME } from './types.js';

const ROW_ROLES = [
  ['header', 'Kopf'],
  ['data', 'Daten'],
  ['section', 'Abschnitt'],
  ['total', 'Summe'],
];
export function Inspector({
  doc,
  o,
  field,
  cell,
  expert,
  editable = true,
  about,
  onBack,
  onChange,
  onCell,
  onDelete,
  sections,
}) {
  const { S, A } = useApp();
  const [val, setVal] = useState('');
  const [error, setError] = useState(null);
  useEffect(() => {
    setVal(field ? fieldText(field) : '');
    setError(null);
  }, [field?.key, field?.raw]);
  const edit = (text) => {
    setVal(text);
    setError(null);
  };
  const schema = SCHEMAS.find((x) => x.id === doc.schema);
  if (!o && !about) return null;
  if (!o)
    return html`<${PaneSection} title="Dokument"><${Props} rows=${[
      [
        'Titel',
        editable
          ? html`<input
              key=${'t' + doc.title}
              class="input"
              aria-label="Titel"
              defaultValue=${doc.title}
              onBlur=${(e) => e.target.value.trim() && e.target.value !== doc.title && A.updateDoc(doc.id, { title: e.target.value.trim() })}
            />`
          : doc.title,
      ],
      [
        'Datum',
        editable
          ? html`<${DateField}
              key=${doc.id}
              label="Datum"
              value=${doc.date}
              commit=${(day) => A.updateDoc(doc.id, { documentDate: day || null })}
            />`
          : showDate(doc.date) || '—',
      ],
      [
        'Ordner',
        editable
          ? html`<${Select}
              aria-label="Ordner"
              value=${doc.folder}
              set=${(id) => A.moveDocs([doc.id], id)}
              placeholder="Anderer Ordner"
              options=${[['all', 'Kein Ordner'], ...targets(S).map((f) => [f.id, folderPath(S, f.id)])]}
            />`
          : folderPath(S, doc.folder) || '—',
      ],
      [
        'Labels',
        html`${editable ? html`<${LabelField} doc=${doc} />` : null}${doc.labels.length ? html`<div class="chips"><${LabelChips} doc=${doc} fixed=${!editable} /></div>` : editable ? null : '—'}`,
      ],
    ]} /></${PaneSection}>
    <${PaneSection} title="Daten"><${Props} rows=${[
      [
        'Schema',
        html`${editable ? html`<${SchemaField} doc=${doc} />` : (schema?.name ?? 'Ohne Schema')}${schema ? html`<small>${schema.assign.labels.length ? `Über Label „${schema.assign.labels[0]}“. ` : ''}<a href=${BASE + 'schema/' + schema.id}>Schema öffnen</a></small>` : null}`,
      ],
      [
        'Fassungen',
        schema
          ? html`<a href=${BASE + 'data/' + schema.id}>Daten ansehen</a>`
          : html`<span class="muted">Erst mit einem Schema</span>`,
      ],
    ]} /></${PaneSection}>
    ${sections}`;
  /* The chosen object: its own section first, with the way back, then the place in the document. */
  const main = (children) => html`<${PaneSection}
    title=${html`<${IconBtn} n="arrow-left" s=${14} label="Zurück zu allen Werten" title="Alle Werte" onClick=${onBack} /><span class="state-dot" style=${{ background: TYPE_COLOR[o.type], borderRadius: 'var(--dv-radius-xs)' }}></span>${TYPE_NAME[o.type]}`}
    right=${o.virtual ? null : o.manual ? 'manuell' : 'erkannt'}
    >${children}</${PaneSection}
  >`;
  const remove =
    expert && onDelete
      ? html`<${Btn} kind="sm danger" icon="trash-2" onClick=${onDelete}>${TYPE_NAME[o.type]} löschen</${Btn}>`
      : null;
  const geom =
    !expert || o.virtual
      ? null
      : html`<${PaneSection} title="Geometrie"><dl class="kv num"><dt>Seite</dt><dd>${o.page}</dd><dt>Position</dt><dd>x ${pct(o.x)} · y ${pct(o.y)}</dd><dt>Größe</dt><dd>${pct(o.w)} × ${pct(o.h)}</dd></dl>${remove}</${PaneSection}>`;
  if (o.type === 'field') {
    if (!field)
      return html`${main(
        html`<${Props}
          rows=${[
            [
              'Feld',
              html`<${Select}
                  id="insp-fieldkey"
                  placeholder="Feld wählen …"
                  set=${(key) => onChange({ key, apiKey: undefined, label: schema.fields.find((x) => x.key === key)?.name })}
                  options=${(schema?.fields || []).map((x) => [x.key, x.name])}
                /><small
                  >${schema ? 'Der Text im Bereich wird zum Wert des Feldes; die Markierung lernt Docuvate als Beispiel.' : 'Ordnen Sie zuerst ein Schema zu.'}</small
                >`,
              'insp-fieldkey',
            ],
          ]}
        />`
      )}${geom}`;
    const done = ['confirmed', 'corrected'].includes(field.st);
    return html`${main(
      html`<div class="pane-v">
          <${FieldState} f=${field} /><b
            >${{ confirmed: 'Bestätigt', corrected: 'Manuell korrigiert', missing: field.notPresent ? 'Nicht vorhanden (bestätigt)' : field.optional ? 'Noch ohne Wert' : 'Nicht gefunden', extracted: field.bad ? 'Passt nicht zum Feld' : needsLook(field) ? 'Unsicher' : 'Erkannt' }[field.st]}</b
          >${field.st === 'extracted' ? html`<${Badge} tone=${confTone(field.conf)}>${pct(field.conf)}</${Badge}>` : null}
        </div>
        ${
          editable
            ? html`<form
          onSubmit=${(e) => {
            e.preventDefault();
            const r = readValue(field.type, val, field.cur);
            if (r.error) setError(r.error);
            else A.decide(doc.id, field.key, 'correct', r.text);
          }}
        >
          <label for="insp-value">${field.label}</label>
          <div class="pane-in">
            ${
              field.type === 'date'
                ? html`<${DateField}
                    key=${field.key}
                    id="insp-value"
                    value=${parseDate(val)}
                    error=${error}
                    set=${(_, text) => edit(text)}
                  />`
                : html`<input
                    id="insp-value"
                    class="input"
                    aria-invalid=${!!error}
                    value=${val}
                    onInput=${(e) => edit(e.target.value)}
                  />`
            }<${Btn} type="submit">Speichern</${Btn}>
          </div>
          ${error && field.type !== 'date' ? html`<small class="err" role="alert">${error}</small>` : null}
        </form>
        <div class="btns">
          <${Btn} kind="primary sm" icon="check" disabled=${done || field.value == null || field.bad} onClick=${() => A.decide(doc.id, field.key, 'confirm')}>Bestätigen</${Btn}><${Btn} kind="sm" disabled=${field.optional || field.notPresent} onClick=${() => A.decide(doc.id, field.key, 'absent')}>
            Nicht vorhanden</${Btn}>${done ? html`<${Btn} kind="sm ghost" onClick=${() => A.decide(doc.id, field.key, 'reopen')}>Wieder öffnen</${Btn}>` : null}
        </div>`
            : html`<${Props} rows=${[[field.label, fmtVal(field)]]} />`
        }`
    )}
      <${PaneSection} title="Beleg">
        <div class="crop">
          ${field.value == null ? html`<span style=${{ color: 'var(--dv-color-paper-muted)' }}>Keine Fundstelle. Sie können den Wert oben eintragen${expert ? ' oder die Stelle mit „Markieren“ zeigen' : ''}.</span>` : html`<mark>${field.raw ?? fmtVal(field)}</mark>`}
        </div>
        ${o.virtual || field.st === 'missing' ? null : html`<small>Seite ${o.page} · Konfidenz ${pct(field.conf)}</small>`}
      </${PaneSection}>
      ${geom}`;
  }
  if (o.type === 'table') {
    const ncols = o.cols.length + 1,
      nrows = o.rows.length + 1;
    const grid = o.grid ?? [o.head ?? [], ...(o.cells ?? [])];
    if (cell) {
      const txt = grid[cell.r]?.[cell.c] ?? '';
      const role = (o.roles || {})[cell.r] || 'data';
      return main(
        html`<b>Zelle Zeile ${cell.r + 1}, Spalte ${cell.c + 1}</b>
          <${Props}
            rows=${[
              [
                'Inhalt',
                html`<input
                  id="insp-cell"
                  key=${o.id + cell.r + ':' + cell.c + txt}
                  class="input"
                  defaultValue=${txt}
                  onBlur=${(e) => e.target.value !== txt && onCell(cell.r, cell.c, e.target.value)}
                  onKeyDown=${(e) => e.key === 'Enter' && e.target.blur()}
                />`,
                'insp-cell',
              ],
              [
                'Zeilenrolle',
                html`<${Select}
                  id="insp-role"
                  value=${role}
                  set=${(v) => onChange({ roles: { ...(o.roles || {}), [cell.r]: v } })}
                  options=${ROW_ROLES}
                />`,
                'insp-role',
              ],
            ]}
          />${remove}`
      );
    }
    return html`${main(
      html`<dl class="kv">
          <dt>Art</dt>
          <dd>${o.semantic ?? 'Tabelle'}</dd>
          <dt>Struktur</dt>
          <dd class="num">
            ${nrows} Zeilen × ${ncols}${' '}
            Spalten${(o.merges || []).length ? ` · ${o.merges.length} verbunden` : ''}
          </dd>
        </dl>
        ${grid.some((r) => r.some((c) => c)) ? null : html`<small>Noch keine Zellinhalte. „Im Bereich erkennen“ schlägt Grenzen aus dem Text vor; Sie können sie auch selbst setzen.</small>`}
        <small
          >Klicken Sie in eine Zelle, um sie zu bearbeiten. Grenzen gehören nur zu dieser
          Tabelle.</small
        >`
    )}${geom}`;
  }
  if (o.type === 'image')
    return html`${main(
      html`<dl class="kv">
        <dt>Art</dt>
        <dd>${o.meta?.kind ?? 'Bild'}</dd>
      </dl>`
    )}${geom}`;
  if (o.type === 'heading')
    return html`${main(
      html`<${Props}
        rows=${[
          ['Text', o.label],
          [
            'Ebene',
            html`<${Seg}
              label="Ebene"
              value=${o.level ?? 2}
              set=${(level) => onChange({ level })}
              items=${[1, 2, 3].map((l) => [l, 'H' + l])}
            />`,
          ],
        ]}
      />`
    )}${geom}`;
  return html`${main(html`<div class="crop" style=${{ whiteSpace: 'pre-wrap' }}>${o.text || '—'}</div>`)}${geom}`;
}
