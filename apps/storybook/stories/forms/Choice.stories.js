// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Seg, Switch } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { useState } from 'react';
import { expect } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Forms/Choice',
};

function SwitchDemo({ t, start = false, disabled }) {
  const [on, set] = useState(start);
  return html`<${Switch}
    on=${on}
    set=${set}
    disabled=${disabled}
    label=${t('Erinnerung per E-Mail', 'Reminder by email')}
  />`;
}
function SegDemo({ t }) {
  const [value, set] = useState('list');
  return html`<${Seg}
    label=${t('Ansicht', 'View')}
    value=${value}
    set=${set}
    items=${[
      ['list', t('Liste', 'List')],
      ['folders', t('Ordner', 'Folders')],
      ['calendar', t('Kalender', 'Calendar')],
    ]}
  />`;
}

export const OnOff = {
  parameters: { text: { de: ['Schalter'], en: ['Switch'] } },
  render: (_, context) => html`<${SwitchDemo} t=${words(context)} />`,
  play: async ({ canvas, userEvent }) => {
    const box = canvas.getByRole('switch');
    await userEvent.click(box);
    await expect(box).toHaveAttribute('aria-checked', 'true');
  },
};
export const OnOffDisabled = {
  parameters: { text: { de: ['Schalter, gesperrt'], en: ['Switch, disabled'] } },
  render: (_, context) =>
    html`<${SwitchDemo} t=${words(context)} start=${true} disabled=${true} />`,
};
export const Segmented = {
  parameters: { text: { de: ['Ansicht wechseln'], en: ['Changing the view'] } },
  render: (_, context) => html`<${SegDemo} t=${words(context)} />`,
  play: async ({ canvas, userEvent, globals }) => {
    const t = words({ globals });
    await userEvent.click(canvas.getByRole('button', { name: t('Ordner', 'Folders') }));
    await expect(canvas.getByRole('button', { name: t('Ordner', 'Folders') })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(canvas.getByRole('button', { name: t('Liste', 'List') })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  },
};
export const Checkbox = {
  parameters: { text: { de: ['Kontrollkästchen'], en: ['Checkbox'] } },
  render: (_, context) =>
    html`<label class="sb-row"
      ><input
        type="checkbox"
        defaultChecked=${true}
      />${words(context)('Auch Unterordner durchsuchen', 'Search subfolders too')}</label
    >`,
};
