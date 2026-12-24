// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Btn, Empty } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Information/Empty state',
};

export const NextStep = {
  parameters: { text: { de: ['Mit nächstem Schritt'], en: ['With a next step'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<${Empty} icon="folder" title=${t('Noch keine Dokumente', 'No documents yet')}><p>${t('Laden Sie das erste Dokument hoch.', 'Upload the first one.')}</p><${Btn} kind="primary" icon="upload">${t('Importieren', 'Import')}</${Btn}></${Empty}>`;
  },
};
export const WithMascot = {
  parameters: { text: { de: ['Alles erledigt'], en: ['All done'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<${Empty} img="./mascot/mascot-base/mascot-base-480.webp" title=${t('Alles erledigt', 'All done')}><p>${t('Es gibt gerade keine Aufgaben.', 'There are no tasks right now.')}</p></${Empty}>`;
  },
};
