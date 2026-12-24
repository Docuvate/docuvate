// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Badge, Dot } from '@docuvate/web-next/src/components/kit.js';
import { Badge as StateBadge, ValState } from '@docuvate/web-next/src/components/ui.js';
import { Icon, html } from '@docuvate/web-next/src/lib/html.js';
import { STATE } from '@docuvate/web-next/src/state/fieldTypes.js';

const DOC = [
  'Shows the state of a document, a value or a setting.',
  '',
  '**When to use:** where the state changes what the person does next.',
  '',
  '**Not for:** decoration, or a state that is always the same.',
  '',
  '- Colour never stands alone. There is always a word, or a tooltip where space is short.',
  '- `ok` done, `warn` look at it, `err` failed, `info` new. No tone: neutral.',
].join('\n');

export default {
  title: 'Information/Status',
  parameters: {
    docs: {
      description: {
        component: DOC,
      },
    },
  },
};

export const Badges = {
  render: () =>
    html`<div class="sb-row"><${Badge}>Entwurf</${Badge}><${Badge} tone="ok">Aktiv</${Badge}><${Badge} tone="warn">Unsicher</${Badge}><${Badge} tone="err">Fehlgeschlagen</${Badge}><${Badge} tone="info">Neu</${Badge}></div>`,
};
/** The states a document goes through. */
export const DocumentStates = {
  render: () =>
    html`<div class="sb-row">
      ${Object.keys(STATE).map((s) => html`<${StateBadge} key=${s} state=${s} />`)}
    </div>`,
};
/** The dot in front of a value that was read from a document. */
export const ValueStates = {
  render: () =>
    html`<div class="sb-stack">
      ${[
        ['confirmed', 1, 'Bestätigt'],
        ['extracted', 0.95, 'Erkannt'],
        ['extracted', 0.6, 'Unsicher'],
        ['suggested', 1, 'Vorschlag'],
        ['missing', 1, 'Fehlt'],
        ['rejected', 1, 'Verworfen'],
      ].map(
        ([st, conf, text]) =>
          html`<div key=${text} class="sb-row"><${ValState} st=${st} conf=${conf} />${text}</div>`
      )}
    </div>`,
};
export const Labels = {
  render: () =>
    html`<div class="chips">
      <span class="tagc"><${Dot} c="var(--dv-color-label-preset-blue)" />Steuer</span
      ><span class="tagc"><${Dot} c="var(--dv-color-label-preset-emerald)" />Haus und Garten</span>
    </div>`,
};
/** Something the person should know before going on. */
export const Notice = {
  render: () =>
    html`<div class="reason">
      <${Icon} n="info" /><span>Der Entwurf gilt erst, wenn Sie ihn aktivieren.</span>
    </div>`,
};
