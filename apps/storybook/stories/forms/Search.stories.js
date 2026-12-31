// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Card, Filter, ListBar, NoHits, Search } from '@docuvate/web-next/src/components/parts.js';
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
function ListBarDemo({ t }) {
  const [q, setQ] = useState('');
  const [view, setView] = useState('cards');
  const found = names(t).filter(([, name]) => name.toLowerCase().includes(q.toLowerCase()));
  const bar = html`<${ListBar}
    label=${t('Dokumente durchsuchen', 'Search documents')}
    placeholder=${t('Suchen', 'Search')}
    q=${q}
    setQ=${setQ}
    view=${view}
    setView=${setView}
    viewLabel=${t('Ansicht', 'View')}
    views=${[
      ['cards', t('Karten', 'Cards')],
      ['list', t('Liste', 'List')],
    ]}
  />`;
  if (!found.length)
    return html`<div>
      ${bar}<${NoHits}
        title=${t('Keine Treffer', 'Nothing found')}
        text=${t('Kein Dokument passt zur Suche.', 'No document fits the search.')}
        reset=${() => setQ('')}
        resetLabel=${t('Suche zurücksetzen', 'Clear the search')}
      />
    </div>`;
  return html`<div>
    ${bar}
    <div class=${view === 'cards' ? 'tgrid' : 'rows box0'}>
      ${found.map(([, name]) =>
        view === 'cards'
          ? html`<${Card} key=${name} title=${html`<b>${name}</b>`} />`
          : html`<div key=${name} class="row"><b>${name}</b></div>`
      )}
    </div>
  </div>`;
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
export const CardsOrList = {
  parameters: { text: { de: ['Karten oder Liste'], en: ['Cards or list'] } },
  render: (_, context) => html`<${ListBarDemo} t=${words(context)} />`,
  play: async ({ canvas, userEvent, globals }) => {
    const t = words({ globals });
    await userEvent.click(canvas.getByRole('button', { name: t('Liste', 'List') }));
    await expect(canvas.getByRole('button', { pressed: true })).toHaveTextContent(
      t('Liste', 'List')
    );
    await userEvent.type(canvas.getByRole('searchbox'), 'xyz');
    await userEvent.click(
      canvas.getByRole('button', { name: t('Suche zurücksetzen', 'Clear the search') })
    );
    await expect(canvas.getByRole('searchbox')).toHaveValue('');
  },
};
