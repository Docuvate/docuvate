// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Btn } from '@docuvate/web-next/src/components/kit.js';
import { Commands } from '@docuvate/web-next/src/components/commands.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { useState } from 'react';
import { expect, fn, screen, waitFor } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Overlays/Commands',
};

const run = fn();
function Demo({ t }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(true);
  const all = [
    { t: t('Importieren', 'Import'), icon: 'upload', why: t('Befehl', 'Command'), run },
    { t: t('Kalender', 'Calendar'), icon: 'calendar-days', why: t('Befehl', 'Command'), run },
    {
      t: t('Stromrechnung', 'Electricity bill'),
      icon: 'file-text',
      why: t('Dokument', 'Document'),
      run,
    },
  ];
  return html`<${Btn} icon="search" onClick=${() => setOpen(true)}>${t('Suchen', 'Search')}</${Btn}>${
    open &&
    html`<${Commands}
      title=${t('Suche und Befehle', 'Search and commands')}
      label=${t('Suchbegriff', 'Search term')}
      placeholder=${t('Dokumente, Befehle', 'Documents, commands')}
      closeLabel=${t('Suche schließen', 'Close search')}
      none=${(text) => t('Keine Treffer für: ', 'No results for: ') + text}
      keys=${t('↑↓ wählen · Enter öffnen', '↑↓ choose · Enter opens')}
      q=${q}
      setQ=${setQ}
      results=${all.filter((r) => r.t.toLowerCase().includes(q.toLowerCase()))}
      close=${() => setOpen(false)}
    />`
  }`;
}

export const Keyboard = {
  parameters: {
    text: { de: ['Suchen und öffnen'], en: ['Searching and opening'] },
    docs: { story: { inline: false, height: '340px' } },
  },
  render: (_, context) => html`<${Demo} key=${context.globals.locale} t=${words(context)} />`,
  play: async ({ userEvent }) => {
    const box = await screen.findByRole('textbox');
    await waitFor(() => expect(box).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await expect(document.querySelectorAll('.pal-r button')[1]).toHaveClass('on');
  },
};
