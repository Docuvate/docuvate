// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Btn, Empty } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';

export default {
  title: 'Information/Empty state',
  parameters: {
    docs: { description: { component: 'Says what belongs here and offers the next step.' } },
  },
};

export const NextStep = {
  render: () =>
    html`<${Empty} icon="folder" title="Noch keine Dokumente"><p>Laden Sie das erste Dokument hoch.</p><${Btn} kind="primary" icon="upload">Importieren</${Btn}></${Empty}>`,
};
export const WithMascot = {
  render: () =>
    html`<${Empty} img="./mascot/mascot-base/mascot-base-480.webp" title="Alles erledigt"><p>Es gibt gerade keine Aufgaben.</p></${Empty}>`,
};
