// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { themeCatalog } from '@docuvate/tokens';
import { html } from '@docuvate/web-next/src/lib/html.js';

/** Families in the order they matter; a role that fits none is shown at the end. */
const GROUPS = [
  ['Surfaces', /^(bg|paper|scene-bg|scrim|overlay-)/],
  ['Text', /^text/],
  ['Borders and focus', /^(border|focus)/],
  ['Accent', /^(accent|on-accent)/],
  ['Status', /^(ok|warn|danger|error|on-danger|inbox|suggest|progress)/],
  ['Objects in a document', /^object-/],
  ['Labels', /^(label|chip|tag)/],
  ['Charts', /^chart-/],
];

export default {
  title: 'Foundations/Colour',
  parameters: {
    docs: {
      description: {
        component:
          'Colour roles with their value in the current theme. Pick a role by its meaning, never by its colour.',
      },
    },
  },
};

export const Roles = {
  render: (_, { globals }) => {
    const { colors } = themeCatalog.find((t) => t.id === globals.theme) ?? themeCatalog[0];
    const left = new Set(Object.keys(colors));
    const groups = GROUPS.map(([name, match]) => {
      const roles = [...left].filter((role) => match.test(role));
      roles.forEach((role) => left.delete(role));
      return [name, roles];
    });
    return html`<div class="sb-stack">
      ${[...groups, ['Other', [...left]]].map(
        ([name, roles]) =>
          html`<section key=${name}>
            <h2>${name}</h2>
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
