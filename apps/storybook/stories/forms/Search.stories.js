// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Filter, Search } from '@docuvate/web-next/src/components/parts.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { useState } from 'react';
import { expect } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Forms/Search',
};

const names = (t) => [
  ['tax', t('Stromrechnung', 'Electricity bill')],
  ['tax', t('Steuerbescheid', 'Tax assessment')],
  ['home', t('Mietvertrag', 'Tenancy agreement')],
];
function SearchDemo({ t }) {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const found = names(t).filter(
    ([k, name]) => (kind === 'all' || k === kind) && name.toLowerCase().includes(q.toLowerCase())
  );
  return html`<div>
    <div class="bar-t">
      <${Search}
        label=${t('Dokumente durchsuchen', 'Search documents')}
        placeholder=${t('Suchen', 'Search')}
        value=${q}
        set=${setQ}
      />
      <${Filter}
        label=${t('Bereich', 'Area')}
        value=${kind}
        set=${setKind}
        items=${[
          ['all', t('Alle', 'All')],
          ['tax', t('Steuer', 'Tax')],
          ['home', t('Wohnen', 'Home')],
        ]}
      />
    </div>
    <ul>
      ${found.map(([, name]) => html`<li key=${name}>${name}</li>`)}
    </ul>
  </div>`;
}
function SeveralDemo({ t }) {
  const [value, set] = useState(['tax']);
  return html`<${Filter}
    label=${t('Labels', 'Labels')}
    value=${value}
    set=${(id) => set(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])}
    items=${[
      ['tax', t('Steuer', 'Tax')],
      ['home', t('Wohnen', 'Home')],
      ['car', t('Auto', 'Car')],
    ]}
  />`;
}

export const SearchAndFilter = {
  parameters: { text: { de: ['Liste durchsuchen'], en: ['Searching a list'] } },
  render: (_, context) => html`<${SearchDemo} t=${words(context)} />`,
  play: async ({ canvas, userEvent, globals }) => {
    const t = words({ globals });
    await userEvent.click(canvas.getByRole('button', { name: t('Steuer', 'Tax') }));
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
    await userEvent.type(canvas.getByRole('searchbox'), t('strom', 'elec'));
    await expect(canvas.getAllByRole('listitem')).toHaveLength(1);
  },
};
export const Several = {
  parameters: { text: { de: ['Mehrere zugleich'], en: ['Several at once'] } },
  render: (_, context) => html`<${SeveralDemo} t=${words(context)} />`,
  play: async ({ canvas, userEvent, globals }) => {
    const t = words({ globals });
    await userEvent.click(canvas.getByRole('button', { name: t('Auto', 'Car') }));
    await expect(canvas.getAllByRole('button', { pressed: true })).toHaveLength(2);
  },
};
