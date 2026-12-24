// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { tokenCatalog } from '@docuvate/tokens';
import { html } from '@docuvate/web-next/src/lib/html.js';

export default {
  title: 'Foundations/Space, shape and motion',
  parameters: {
    docs: {
      description: {
        component:
          'Spacing, sizes, radii, elevation, layers and motion are the same in light and dark. An alternate theme may change them.',
      },
    },
  },
};

const of = (prefix) => tokenCatalog.filter((t) => t.id.startsWith(prefix + '.'));
const table = (prefix, sample) => () =>
  html`<table class="sb-table">
    <tbody>
      ${of(prefix).map(
        (t) =>
          html`<tr key=${t.id}>
            <td><code>${t.cssVar}</code></td>
            <td>${t.resolved}</td>
            <td>${sample ? sample(t) : t.comment}</td>
          </tr>`
      )}
    </tbody>
  </table>`;
const boxes = (prefix, style) => () =>
  html`<div class="sb-grid">
    ${of(prefix).map(
      (t) =>
        html`<div key=${t.id} class="sb-token">
          <div class="sb-box" style=${style(`var(${t.cssVar})`)}></div>
          <code>${t.cssVar}</code><span>${t.aliasOf ? `= ${t.aliasOf}` : t.resolved}</span>
        </div>`
    )}
  </div>`;

export const Spacing = {
  render: table(
    'space',
    (t) => html`<div class="sb-bar" style=${{ width: `var(${t.cssVar})` }}></div>`
  ),
};
export const ControlSizes = { render: table('control') };
export const Radii = { render: boxes('radius', (v) => ({ borderRadius: v })) };
export const Elevation = { render: boxes('elevation', (v) => ({ boxShadow: v })) };
export const Layers = { render: table('z') };
export const Motion = { render: table('motion') };
