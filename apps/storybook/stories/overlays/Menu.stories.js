// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Menu } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { expect, fn, screen, waitFor } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

const rename = fn();

export default {
  title: 'Overlays/Menu',
  parameters: {
    controls: { disable: false },
    samples: { de: { label: 'Aktionen' }, en: { label: 'Actions' } },
    docs: {
      story: { inline: false, height: '320px' },
    },
  },
  args: { label: undefined, align: 'left' },
  argTypes: { align: { control: 'inline-radio', options: ['left', 'right'] } },
  render: (args, context) => {
    const t = words(context);
    return html`<${Menu}
      ...${args}
      items=${[
        { t: t('Umbenennen', 'Rename'), icon: 'pencil', run: rename },
        { t: t('Verschieben', 'Move'), icon: 'folder-input', run: () => {} },
        {
          t: t('Veröffentlichen', 'Publish'),
          icon: 'lock',
          off: t('Zuerst alle Werte bestätigen', 'Confirm all values first'),
          run: () => {},
        },
        { t: t('Löschen', 'Delete'), icon: 'trash-2', red: true, run: () => {} },
      ]}
    />`;
  },
};

export const Open = {
  parameters: { text: { de: ['Aktionen'], en: ['Actions'] } },
  play: async ({ canvas, userEvent, globals }) => {
    const t = words({ globals });
    await userEvent.click(canvas.getByRole('button', { name: t('Aktionen', 'Actions') }));
    await expect(await screen.findByRole('menu')).toBeVisible();
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: t('Umbenennen', 'Rename') })).toHaveFocus()
    );
  },
};
export const Keyboard = {
  parameters: { text: { de: ['Mit der Tastatur'], en: ['With the keyboard'] } },
  play: async ({ canvas, userEvent, globals }) => {
    const t = words({ globals });
    const trigger = canvas.getByRole('button', { name: t('Aktionen', 'Actions') });
    await userEvent.click(trigger);
    await screen.findByRole('menu');
    await userEvent.keyboard('{ArrowDown}');
    await expect(screen.getByRole('menuitem', { name: t('Verschieben', 'Move') })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(screen.queryByRole('menu')).toBeNull();
    await expect(trigger).toHaveFocus();
  },
};
export const LongList = {
  parameters: { text: { de: ['Lange Liste'], en: ['Long list'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<${Menu}
      label=${t('Label wählen', 'Choose a label')}
      align="left"
      items=${t(
        'Auto Bank Garten Gesundheit Haus Reisen Steuer Strom Versicherung',
        'Bank Car Garden Health House Insurance Stocks Studies Travel'
      )
        .split(' ')
        .map((name, i) => ({ t: name, on: i === 6, run: () => {} }))}
    />`;
  },
  play: async ({ canvas, userEvent, globals }) => {
    const t = words({ globals });
    await userEvent.click(
      canvas.getByRole('button', { name: t('Label wählen', 'Choose a label') })
    );
    await userEvent.type(await screen.findByRole('searchbox'), 'st');
    await expect(screen.getAllByRole('menuitemcheckbox')).toHaveLength(2);
  },
};
