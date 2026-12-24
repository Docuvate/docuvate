// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Schema and labels of the open document, the same in the ribbon and in the inspector. */
import { Select } from '../../components/select.js';
import { html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';
import { LABELS, SCHEMAS } from '../../state/workspace.js';

export function SchemaField({ doc, cls = '', prefix = '' }) {
  const { A } = useApp();
  const cur = SCHEMAS.find((x) => x.id === doc.schema);
  return html`<${Select}
    class=${cls}
    aria-label="Schema"
    value=${cur?.id}
    placeholder="Schema zuordnen …"
    set=${(id) => A.setSchema(doc.id, id)}
    options=${SCHEMAS.filter((x) => x.active || x.id === cur?.id).map((x) => [x.id, prefix + x.name])}
  />`;
}

export function LabelField({ doc, cls = '' }) {
  const { A } = useApp();
  return html`<${Select}
    class=${cls}
    aria-label="Label hinzufügen"
    placeholder="Label hinzufügen …"
    set=${(l) => A.setLabels(doc.id, [...doc.labels, l])}
    options=${LABELS.filter((l) => !doc.labels.includes(l)).map((l) => [l, l])}
  />`;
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
