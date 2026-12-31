// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Fields, schema and labels of the open document, the same in the ribbon and in the panes. */
import { Tag } from '../../components/parts.js';
import { Select } from '../../components/select.js';
import { FieldState, fmtVal } from '../../components/ui.js';
import { html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';
import { LABELS, SCHEMAS } from '../../state/workspace.js';

const shown = (f) => {
  if (f.notPresent) return 'nicht vorhanden';
  if (f.optional) return '—';
  return f.st === 'missing' ? 'fehlt' : fmtVal(f);
};

/** Rows with name and value inside an `.outline`. */
export const FieldList = ({ fields, value, pick }) =>
  fields.map(
    (f) =>
      html`<button
        key=${f.key}
        class=${'fl' + (f.key === value ? ' on' : '')}
        title=${fmtVal(f)}
        onClick=${() => pick(f.key)}
      >
        <${FieldState} f=${f} /><span>${f.label}</span
        ><span class=${'num' + (f.value == null ? ' muted' : '')}>${shown(f)}</span>
      </button>`
  );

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

export function LabelChips({ doc, fixed }) {
  const { A } = useApp();
  return doc.labels.map(
    (l) =>
      html`<${Tag} key=${l} removeLabel=${'Label entfernen: ' + l} remove=${
        fixed
          ? undefined
          : () =>
              A.setLabels(
                doc.id,
                doc.labels.filter((x) => x !== l)
              )
      }>${l}</${Tag}>`
  );
}
