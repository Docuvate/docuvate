// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Parts of the ribbon: buttons, groups and the fields of the schema and the table tools. */
import { Fragment, useEffect, useRef } from 'react';

import { FieldState, fmtVal } from '../../components/ui.js';
import { cellState, tableChange } from '../../editor/tableOps.js';
import { Icon, html } from '../../lib/html.js';

/** `why` says what is missing while the button is disabled, `k` its key. */
const button = (cls, size) =>
  function RibbonButton({ ic, l, on, dis, why, run, k }) {
    return html`<button
      type="button"
      class=${cls}
      aria-pressed=${on}
      disabled=${dis}
      aria-keyshortcuts=${k}
      title=${dis ? why : k ? `${l} (${k})` : l}
      onClick=${run}
    >
      <${Icon} n=${ic} s=${size} />${l}
    </button>`;
  };
export const RibbonBtn = button('rb', 18);
export const RibbonSmall = button('rb small', 14);

export const Group = ({ cap, cls = '', children }) =>
  html`<div class=${'grp ' + cls}>
    <div class="items">${children}</div>
    <div class="cap">${cap}</div>
  </div>`;

const hint = (f) => {
  if (f.value != null) return `${f.label}: ${fmtVal(f)}`;
  if (f.notPresent) return `${f.label}: nicht vorhanden`;
  return `${f.label}: noch ohne Wert. Anklicken und im Dokument zeigen.`;
};

/** All fields of the schema with their values. `value`: key of the chosen one. */
export function FieldStrip({ fields, value, pick }) {
  const strip = useRef(null);
  useEffect(() => {
    strip.current
      ?.querySelector('[aria-pressed=true]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [value]);
  return html`<div class="fstrip" role="group" aria-label="Felder des Schemas" ref=${strip}>
    ${fields.map(
      (f) =>
        html`<button
          type="button"
          key=${f.key}
          class="fs"
          aria-pressed=${f.key === value}
          title=${hint(f)}
          onClick=${() => pick(f.key)}
        >
          <${FieldState} f=${f} /><span>${f.label}</span
          >${f.value != null || f.notPresent ? html`<span class="fs-v num">${f.notPresent ? 'nicht vorhanden' : fmtVal(f)}</span>` : null}
        </button>`
    )}
  </div>`;
}

/** Tools for the chosen `table` and `cell`; `edit(table, change, name)` stores what they do. */
export function TableTools({ table, cell, drawing, draw, read, edit }) {
  const { joined, canMerge, role } = cellState(table, cell);
  const onCell = table && cell;
  const Tool = (ic, l, op, ok, why, on) =>
    html`<${RibbonSmall}
      ic=${ic}
      l=${l}
      on=${on}
      dis=${!ok}
      why=${why}
      run=${() => {
        const [name, change] = tableChange(table, cell, op);
        edit(table, change, name);
      }}
    />`;
  const [noTable, noCell] = ['Wählen Sie eine Tabelle.', 'Wählen Sie eine Zelle.'];
  return html`<${Fragment}>
    <${Group} cap="Anlegen"><${RibbonBtn} ic="table-2" l="Tabelle zeichnen" on=${drawing} run=${draw} /><${RibbonBtn} ic="wand-sparkles" l="Im Bereich erkennen" dis=${!table} why="Zeichnen oder wählen Sie zuerst eine Tabelle." run=${read} /></${Group}>
    <${Group} cap="Grenzen: Ziehen verschiebt, Doppelklick entfernt">
      <div class="rcol">${Tool('between-vertical-start', 'Spalte teilen', 'addcol', table, noTable)}${Tool('between-horizontal-start', 'Zeile teilen', 'addrow', table, noTable)}</div>
      <div class="rcol">${Tool('eraser', 'Spaltengrenze weg', 'delcol', onCell && table.cols.length, noCell)}${Tool('eraser', 'Zeilengrenze weg', 'delrow', onCell && table.rows.length, noCell)}</div>
    </${Group}>
    <${Group} cap="Zellen">
      <div class="rcol">${Tool('merge', 'Verbinden', 'merge', canMerge, cell ? 'Rechts davon gibt es keine freie Zelle.' : noCell)}${Tool('split', 'Teilen', 'split', joined, 'Wählen Sie eine verbundene Zelle.')}</div>
      <div class="rcol">${Tool('heading', 'Kopfzeile', 'header', onCell, noCell, role === 'header')}${Tool('sigma', 'Summenzeile', 'total', onCell, noCell, role === 'total')}</div>
    </${Group}>
  </${Fragment}>`;
}
