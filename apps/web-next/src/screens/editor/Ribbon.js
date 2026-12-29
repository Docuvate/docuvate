// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Parts of the ribbon: buttons, groups and the fields of the schema. */
import { useEffect, useRef } from 'react';

import { FieldState, fmtVal } from '../../components/ui.js';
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
