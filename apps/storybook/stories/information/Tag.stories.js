// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Tag } from '@docuvate/web-next/src/components/parts.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { useState } from 'react';
import { expect } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Information/Tag',
};

function RemoveDemo({ t }) {
  const [names, set] = useState([t('Steuer', 'Tax'), t('Haus', 'House')]);
  return html`<div class="chips">
    ${names.map((name) => html`<${Tag} key=${name} removeLabel=${t('Label entfernen: ', 'Remove label: ') + name} remove=${() => set(names.filter((x) => x !== name))}>${name}</${Tag}>`)}
  </div>`;
}

export const Labels = {
  parameters: { text: { de: ['Labels'], en: ['Labels'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<div class="chips"><${Tag} c="var(--dv-color-label-preset-blue)">${t('Steuer', 'Tax')}</${Tag}><${Tag} c="var(--dv-color-label-preset-emerald)">${t('Haus und Garten', 'House and garden')}</${Tag}><${Tag}>${t('Ohne Farbe', 'No colour')}</${Tag}></div>`;
  },
};
export const Removable = {
  parameters: { text: { de: ['Zum Entfernen'], en: ['Removable'] } },
  render: (_, context) => html`<${RemoveDemo} key=${context.globals.locale} t=${words(context)} />`,
  play: async ({ canvas, userEvent, globals }) => {
    const t = words({ globals });
    await userEvent.click(
      canvas.getByRole('button', { name: t('Label entfernen: Steuer', 'Remove label: Tax') })
    );
    await expect(canvas.getAllByRole('button')).toHaveLength(1);
  },
};
