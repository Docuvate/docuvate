// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Badge } from '@docuvate/web-next/src/components/kit.js';
import { StateBadge, ValState } from '@docuvate/web-next/src/components/ui.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { STATE } from '@docuvate/web-next/src/state/fieldTypes.js';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Information/Status',
};

export const Badges = {
  parameters: { text: { de: ['Etiketten'], en: ['Badges'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<div class="sb-row"><${Badge}>${t('Entwurf', 'Draft')}</${Badge}><${Badge} tone="ok">${t('Aktiv', 'Active')}</${Badge}><${Badge} tone="warn">${t('Unsicher', 'Uncertain')}</${Badge}><${Badge} tone="err">${t('Fehlgeschlagen', 'Failed')}</${Badge}><${Badge} tone="info">${t('Neu', 'New')}</${Badge}></div>`;
  },
};
export const DocumentStates = {
  parameters: {
    text: {
      de: ['Stand eines Dokuments', 'Diese Schritte durchläuft ein Dokument.'],
      en: [
        'State of a document',
        'The steps a document goes through. The names come from the app and are in German.',
      ],
    },
  },
  render: () =>
    html`<div class="sb-row">
      ${Object.keys(STATE).map((s) => html`<${StateBadge} key=${s} state=${s} />`)}
    </div>`,
};
export const ValueStates = {
  parameters: {
    text: {
      de: ['Stand eines Werts', 'Der Punkt vor einem Wert, der aus einem Dokument gelesen wurde.'],
      en: ['State of a value', 'The dot in front of a value that was read from a document.'],
    },
  },
  render: (_, context) => {
    const t = words(context);
    return html`<div class="sb-stack">
      ${[
        ['confirmed', 1, t('Bestätigt', 'Confirmed')],
        ['extracted', 0.95, t('Erkannt', 'Read')],
        ['extracted', 0.6, t('Unsicher', 'Uncertain')],
        ['suggested', 1, t('Vorschlag', 'Suggested')],
        ['missing', 1, t('Fehlt', 'Missing')],
        ['rejected', 1, t('Verworfen', 'Rejected')],
      ].map(
        ([st, conf, text]) =>
          html`<div key=${text} class="sb-row"><${ValState} st=${st} conf=${conf} />${text}</div>`
      )}
    </div>`;
  },
};
