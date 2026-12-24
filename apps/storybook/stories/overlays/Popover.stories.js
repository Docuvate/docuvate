// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Btn } from '@docuvate/web-next/src/components/kit.js';
import { Popover } from '@docuvate/web-next/src/components/popover.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { useRef, useState } from 'react';
import { expect, screen } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Overlays/Popover',
};

function Demo({ t }) {
  const [open, setOpen] = useState(false);
  const anchor = useRef(null);
  return html`<div class="sb-row" ref=${anchor}><${Btn} icon="info" aria-expanded=${open} onClick=${() => setOpen(!open)}>${t('Woher kommt der Wert?', 'Where does the value come from?')}</${Btn}></div>${open && html`<${Popover} anchor=${anchor} close=${() => setOpen(false)} role="dialog" aria-label=${t('Herkunft', 'Origin')}><p class="pop-p">${t('Seite 1, oben rechts.', 'Page 1, top right.')}</p></${Popover}>`}`;
}

export const Attached = {
  parameters: {
    text: { de: ['An einem Element'], en: ['Attached to an element'] },
    docs: { story: { inline: false, height: '180px' } },
  },
  render: (_, context) => html`<${Demo} t=${words(context)} />`,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(await screen.findByRole('dialog')).toBeVisible();
  },
};
