// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Btn, IconPick } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { useState } from 'react';
import { expect, screen } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Forms/IconPicker',
};

const ICONS = ['receipt', 'house', 'car', 'heart-pulse', 'landmark', 'plane', 'shield', 'zap'];
function Demo({ t }) {
  const [icon, set] = useState('receipt');
  const [open, setOpen] = useState(true);
  return html`<${Btn} icon=${icon} onClick=${() => setOpen(true)}>${t('Symbol ändern', 'Change the icon')}</${Btn}>${open && html`<${IconPick} title=${t('Symbol wählen', 'Choose an icon')} icons=${ICONS} value=${icon} set=${set} onClose=${() => setOpen(false)} />`}`;
}

export const Choosing = {
  parameters: {
    text: { de: ['Symbol wählen'], en: ['Choosing an icon'] },
    docs: { story: { inline: false, height: '340px' } },
  },
  render: (_, context) => html`<${Demo} t=${words(context)} />`,
  play: async () => {
    await expect(await screen.findByRole('button', { name: 'receipt' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  },
};
