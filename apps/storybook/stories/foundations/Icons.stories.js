// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Icon, html } from '@docuvate/web-next/src/lib/html.js';
import { FIELD_TYPES } from '@docuvate/web-next/src/state/fieldTypes.js';
import { SCHEMA_ICONS } from '@docuvate/web-next/src/state/workspace.js';

export default {
  title: 'Foundations/Icons',
  parameters: {
    docs: {
      description: {
        component:
          'Icons come from [Lucide](https://lucide.dev/icons/) and are used by name: `Icon n="receipt"`. They take the colour of the text next to them. An icon supports a word and rarely replaces it.',
      },
    },
  },
};

const icons = (list) =>
  html`<div class="sb-grid">
    ${list.map(([n, text]) => html`<div key=${n} class="sb-row"><${Icon} n=${n} s=${20} /><span>${text}</span></div>`)}
  </div>`;

/** What people can choose for a schema or an automation. */
export const Choosable = { render: () => icons(SCHEMA_ICONS.map((n) => [n, n])) };
export const FieldTypes = { render: () => icons(FIELD_TYPES.map((t) => [t.icon, t.label])) };
export const Sizes = {
  render: () =>
    html`<div class="sb-row">
      ${[14, 16, 18, 24].map((s) => html`<span key=${s} class="sb-row"><${Icon} n="receipt" s=${s} />${s}px</span>`)}
    </div>`,
};
