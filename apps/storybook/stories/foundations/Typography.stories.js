// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { tokenCatalog } from '@docuvate/tokens';
import { html } from '@docuvate/web-next/src/lib/html.js';

export default {
  title: 'Foundations/Typography',
  parameters: {
    docs: {
      description: {
        component: 'Use a type role first. Use the size scale only where no role fits.',
      },
    },
  },
};

const ROLES = [
  ...new Set(tokenCatalog.filter((t) => t.group === 'type').map((t) => t.id.split('.')[1])),
];

export const Roles = {
  render: () =>
    html`<div class="sb-stack">
      ${ROLES.map(
        (role) =>
          html`<div key=${role} class="sb-token">
            <div
              style=${{
                fontSize: `var(--dv-type-${role}-size)`,
                lineHeight: `var(--dv-type-${role}-line-height)`,
                fontWeight: `var(--dv-type-${role}-weight)`,
                letterSpacing: `var(--dv-type-${role}-tracking)`,
              }}
            >
              Rechnung Stadtwerke, 128,40 €
            </div>
            <code>--dv-type-${role}-*</code>
          </div>`
      )}
    </div>`,
};

export const Sizes = {
  render: () =>
    html`<table class="sb-table">
      <tbody>
        ${tokenCatalog
          .filter((t) => t.id.startsWith('font.size.'))
          .map(
            (t) =>
              html`<tr key=${t.id}>
                <td><code>${t.cssVar}</code></td>
                <td>${t.resolved}</td>
                <td style=${{ fontSize: `var(${t.cssVar})` }}>Mietvertrag</td>
              </tr>`
          )}
      </tbody>
    </table>`,
};
