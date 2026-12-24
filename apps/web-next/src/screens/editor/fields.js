// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Schema and labels of the open document, the same in the ribbon and in the inspector. */
import { html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';
import { LABELS, SCHEMAS } from '../../state/workspace.js';

export function SchemaField({ doc, cls = '', prefix = '' }) {
  const { A } = useApp();
  const cur = SCHEMAS.find((x) => x.id === doc.schema);
  return html`<select
    class=${'input ' + cls}
    aria-label="Schema"
    value=${cur?.id ?? ''}
    onChange=${(e) => e.target.value && e.target.value !== cur?.id && A.setSchema(doc.id, e.target.value)}
  >
    ${cur ? null : html`<option value="">Schema zuordnen …</option>`}
    ${SCHEMAS.filter((x) => x.active || x.id === cur?.id).map((x) => html`<option key=${x.id} value=${x.id}>${prefix}${x.name}</option>`)}
  </select>`;
}

export function LabelField({ doc, cls = '' }) {
  const { A } = useApp();
  return html`<select
    class=${'input ' + cls}
    aria-label="Label hinzufügen"
    value=""
    onChange=${(e) => e.target.value && A.setLabels(doc.id, [...doc.labels, e.target.value])}
  >
    <option value="">Label hinzufügen …</option>
    ${LABELS.filter((l) => !doc.labels.includes(l)).map((l) => html`<option key=${l} value=${l}>${l}</option>`)}
  </select>`;
}

export function LabelChips({ doc }) {
  const { A } = useApp();
  return doc.labels.map(
    (l) =>
      html`<span key=${l} class="chip"
        >${l}<button
          type="button"
          aria-label=${'Label entfernen: ' + l}
          onClick=${() =>
            A.setLabels(
              doc.id,
              doc.labels.filter((x) => x !== l)
            )}
        >
          ×
        </button></span
      >`
  );
}
