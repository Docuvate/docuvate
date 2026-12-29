// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Inspector } from '@docuvate/web-next/src/screens/editor/Inspector.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { Ctx } from '@docuvate/web-next/src/state/context.js';
import { setLabelNames, setSchemaGlobals } from '@docuvate/web-next/src/state/workspace.js';
import { useState } from 'react';
import { expect, screen } from 'storybook/test';

const FOLDERS = [
  { id: 'f1', name: 'Haushalt', parentId: null },
  { id: 'f2', name: 'Strom', parentId: 'f1' },
];
const DOC = {
  id: 'd1',
  title: 'Rechnung Stadtwerke',
  date: '2026-03-14',
  folder: 'f2',
  labels: ['Steuer'],
  schema: 's1',
  fields: [],
};

const VALUE = {
  key: 'number',
  label: 'Rechnungsnummer',
  type: 'text',
  value: 'RE-2026-118',
  raw: 'RE-2026-118',
  conf: 0.97,
  st: 'extracted',
};
const MARK = { id: 'o1', type: 'field', page: 1, x: 0.62, y: 0.18, w: 0.2, h: 0.02 };

function Panel(props) {
  const [doc, set] = useState(DOC);
  // The app fills these lists after signing in.
  setLabelNames(['Haus und Garten', 'Rechnung', 'Steuer']);
  setSchemaGlobals([
    { id: 's1', name: 'Rechnung', active: true, fields: [], assign: { labels: ['Rechnung'] } },
  ]);
  const change = (patch) => set((d) => ({ ...d, ...patch }));
  const A = {
    updateDoc: (_, patch) => change(patch),
    moveDocs: (_, folder) => change({ folder }),
    setLabels: (_, labels) => change({ labels }),
    setSchema: (_, schema) => change({ schema }),
  };
  return html`<${Ctx.Provider} value=${{ S: { folders: FOLDERS }, A }}><div class="sb-panel"><${Inspector} doc=${doc} about ...${props} /></div></${Ctx.Provider}>`;
}

export default {
  title: 'Patterns/Document panel',
};

export const Fields = {
  parameters: { text: { de: ['Felder eines Dokuments'], en: ['Fields of a document'] } },
  render: () => html`<${Panel} />`,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Label hinzufügen' }));
    await userEvent.click(screen.getByRole('option', { name: 'Rechnung' }));
    await expect(canvas.getByRole('button', { name: 'Label entfernen: Rechnung' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Label entfernen: Steuer' }));
    await expect(canvas.queryByRole('button', { name: 'Label entfernen: Steuer' })).toBeNull();
  },
};

export const OneValue = {
  parameters: { text: { de: ['Ein erkannter Wert'], en: ['One recognised value'] } },
  render: () =>
    html`<${Panel} o=${MARK} field=${VALUE} expert onBack=${() => {}} onDelete=${() => {}} />`,
};
