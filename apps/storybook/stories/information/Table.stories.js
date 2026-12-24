// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Badge } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Information/Table',
};

export const Rows = {
  parameters: { text: { de: ['Dokumente'], en: ['Documents'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<div
      class="table box0"
      tabindex="0"
      role="region"
      aria-label=${t('Dokumente', 'Documents')}
    >
      <table>
        <thead>
          <tr>
            <th>${t('Dokument', 'Document')}</th>
            <th>${t('Stand', 'State')}</th>
            <th class="r">${t('Betrag', 'Amount')}</th>
          </tr>
        </thead>
        <tbody>
          ${[
            [
              t('Stromrechnung', 'Electricity bill'),
              t('Bestätigt', 'Confirmed'),
              'ok',
              t('84,20 €', '€84.20'),
            ],
            [
              t('Wasserrechnung', 'Water bill'),
              t('Unsicher', 'Uncertain'),
              'warn',
              t('31,75 €', '€31.75'),
            ],
            [
              t('Handyvertrag', 'Phone contract'),
              t('Bestätigt', 'Confirmed'),
              'ok',
              t('19,99 €', '€19.99'),
            ],
          ].map(
            ([name, state, tone, sum]) =>
              html`<tr key=${name}><td>${name}</td><td><${Badge} tone=${tone}>${state}</${Badge}></td><td class="r num">${sum}</td></tr>`
          )}
        </tbody>
      </table>
    </div>`;
  },
};
