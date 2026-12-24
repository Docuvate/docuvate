// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Bar } from '@docuvate/web-next/src/components/parts.js';
import { html } from '@docuvate/web-next/src/lib/html.js';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Information/Progress',
};

export const Running = {
  parameters: { text: { de: ['Etwas läuft'], en: ['Something is running'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<div>
      <p>${t('120 von 300 Dokumenten übernommen', '120 of 300 documents imported')}</p>
      <${Bar} value=${120 / 300} />
    </div>`;
  },
};
export const Quality = {
  parameters: { text: { de: ['Anteil mit Wertung'], en: ['A share with a rating'] } },
  render: () =>
    html`<div class="sb-stack">
      ${[
        [0.96, 'ok'],
        [0.78, 'warn'],
        [0.41, 'err'],
      ].map(
        ([v, tone]) =>
          html`<span key=${tone} class="num sb-row"
            ><${Bar} value=${v} tone=${tone} />${Math.round(v * 100)} %</span
          >`
      )}
    </div>`,
};
