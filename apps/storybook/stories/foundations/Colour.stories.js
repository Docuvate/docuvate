// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { themeCatalog } from '@docuvate/tokens';
import { html } from '@docuvate/web-next/src/lib/html.js';

import { words } from '../../.storybook/globals.js';

/** Families in the order they matter; a role that fits none is shown at the end. */
const GROUPS = [
  ['Flächen', 'Surfaces', /^(bg|paper|scene-bg|scrim|overlay-)/],
  ['Text', 'Text', /^text/],
  ['Rahmen und Fokus', 'Borders and focus', /^(border|focus)/],
  ['Akzent', 'Accent', /^(accent|on-accent)/],
  ['Status', 'Status', /^(ok|warn|danger|error|on-danger|inbox|suggest|progress)/],
  ['Objekte im Dokument', 'Objects in a document', /^object-/],
  ['Labels', 'Labels', /^(label|chip|tag)/],
  ['Diagramme', 'Charts', /^chart-/],
];

export default {
  title: 'Foundations/Colour',
};

export const Roles = {
  parameters: { text: { de: ['Farbrollen'], en: ['Colour roles'] } },
  render: (_, { globals }) => {
    const t = words({ globals });
    const { colors } = themeCatalog.find((t) => t.id === globals.theme) ?? themeCatalog[0];
    const left = new Set(Object.keys(colors));
    const groups = GROUPS.map(([de, en, match]) => {
      const roles = [...left].filter((role) => match.test(role));
      roles.forEach((role) => left.delete(role));
      return [t(de, en), roles];
    });
    return html`<div class="sb-stack">
      ${[...groups, [t('Weitere', 'Other'), [...left]]].map(
        ([name, roles]) =>
          html`<section key=${name}>
            <h3>${name}</h3>
            <div class="sb-grid">
              ${roles.map(
                (role) =>
                  html`<div key=${role} class="sb-token">
                    <div class="sb-swatch" style=${{ background: `var(--dv-color-${role})` }}></div>
                    <code>--dv-color-${role}</code><span>${colors[role]}</span>
                  </div>`
              )}
            </div>
          </section>`
      )}
    </div>`;
  },
};
