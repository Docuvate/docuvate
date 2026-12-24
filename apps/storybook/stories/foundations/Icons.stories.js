// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Icon, html } from '@docuvate/web-next/src/lib/html.js';
import { FIELD_TYPES } from '@docuvate/web-next/src/state/fieldTypes.js';
import { SCHEMA_ICONS } from '@docuvate/web-next/src/state/workspace.js';

export default {
  title: 'Foundations/Icons',
};

const icons = (list) =>
  html`<div class="sb-grid">
    ${list.map(([n, text]) => html`<div key=${n} class="sb-row"><${Icon} n=${n} s=${20} /><span>${text}</span></div>`)}
  </div>`;

export const Choosable = {
  parameters: {
    text: {
      de: ['Zur Auswahl', 'Was Menschen für ein Schema oder eine Automation wählen können.'],
      en: ['To choose from', 'What people can pick for a schema or an automation.'],
    },
  },
  render: () => icons(SCHEMA_ICONS.map((n) => [n, n])),
};
export const FieldTypes = {
  parameters: {
    text: {
      de: ['Arten von Feldern'],
      en: ['Kinds of fields', 'The names come from the app and are in German.'],
    },
  },
  render: () => icons(FIELD_TYPES.map((t) => [t.icon, t.label])),
};
export const Sizes = {
  parameters: { text: { de: ['Größen'], en: ['Sizes'] } },
  render: () =>
    html`<div class="sb-row">
      ${[14, 16, 18, 24].map((s) => html`<span key=${s} class="sb-row"><${Icon} n="receipt" s=${s} />${s}px</span>`)}
    </div>`,
};
