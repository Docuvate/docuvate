// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Menu } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { expect, fn, screen, waitFor } from 'storybook/test';

const rename = fn();

const DOC = [
  'Several actions for one thing, behind one button.',
  '',
  '**When to use:** actions that are needed now and then. The most frequent one stays outside as a button.',
  '',
  '**Not for:** choosing a value in a form (use a `select`) or going to other pages.',
  '',
  '- Grows out of its trigger, without a gap.',
  '- Arrow keys move, Escape closes and gives the focus back.',
  '- More than eight entries get a search field.',
  '- An entry that is off says why in its tooltip. Deleting comes last and is red.',
].join('\n');

export default {
  title: 'Overlays/Menu',
  parameters: {
    controls: { disable: false },
    docs: {
      story: { inline: false, height: '320px' },
      description: {
        component: DOC,
      },
    },
  },
  args: { label: 'Aktionen', align: 'left' },
  argTypes: { align: { control: 'inline-radio', options: ['left', 'right'] } },
  render: (args) =>
    html`<${Menu}
      ...${args}
      items=${[
        { t: 'Umbenennen', icon: 'pencil', run: rename },
        { t: 'Verschieben', icon: 'folder-input', run: () => {} },
        { t: 'Veröffentlichen', icon: 'lock', off: 'Zuerst alle Werte bestätigen', run: () => {} },
        { t: 'Löschen', icon: 'trash-2', red: true, run: () => {} },
      ]}
    />`,
};

export const Open = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Aktionen' }));
    await expect(await screen.findByRole('menu')).toBeVisible();
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Umbenennen' })).toHaveFocus());
  },
};
export const Keyboard = {
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Aktionen' });
    await userEvent.click(trigger);
    await screen.findByRole('menu');
    await userEvent.keyboard('{ArrowDown}');
    await expect(screen.getByRole('menuitem', { name: 'Verschieben' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(screen.queryByRole('menu')).toBeNull();
    await expect(trigger).toHaveFocus();
  },
};
export const LongList = {
  render: () =>
    html`<${Menu}
      label="Label wählen"
      align="left"
      items=${['Auto', 'Bank', 'Garten', 'Gesundheit', 'Haus', 'Reisen', 'Steuer', 'Strom', 'Versicherung'].map((t, i) => ({ t, on: i === 6, run: () => {} }))}
    />`,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Label wählen' }));
    await userEvent.type(await screen.findByRole('searchbox'), 'st');
    await expect(screen.getAllByRole('menuitemcheckbox')).toHaveLength(2);
  },
};
