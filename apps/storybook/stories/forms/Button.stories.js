// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Btn, IconBtn } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { expect, fn } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Forms/Button',
  parameters: {
    controls: { disable: false },
    samples: { de: { label: 'Speichern' }, en: { label: 'Save' } },
  },
  render: ({ label, ...args }) => html`<${Btn} ...${args}>${label}</${Btn}>`,
  args: { label: undefined, kind: '', icon: '', disabled: false, onClick: fn() },
  argTypes: {
    kind: {
      control: 'select',
      options: ['', 'primary', 'ghost', 'danger', 'danger solid', 'primary lg', 'sm'],
      text: { de: 'Wichtigkeit der Aktion', en: 'How important the action is' },
    },
    icon: {
      control: 'text',
      text: { de: 'Name eines Symbols von Lucide', en: 'Name of a Lucide icon' },
    },
    label: { control: 'text', text: { de: 'Nennt die Aktion', en: 'Names the action' } },
    disabled: { control: 'boolean', text: { de: 'Gesperrt', en: 'Cannot be used' } },
  },
};

export const Default = {
  parameters: { text: { de: ['Standard'], en: ['Default'] } },
  play: async ({ canvas, userEvent, args, globals }) => {
    const t = words({ globals });
    await userEvent.click(canvas.getByRole('button', { name: t('Speichern', 'Save') }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};
export const Primary = {
  args: { kind: 'primary' },
  parameters: {
    text: {
      de: ['Hauptaktion', 'Höchstens eine je Seite oder Dialog.'],
      en: ['Main action', 'At most one per page or dialog.'],
    },
  },
};
export const WithIcon = {
  args: { icon: 'upload' },
  parameters: {
    text: { de: ['Mit Symbol'], en: ['With an icon'] },
    samples: { de: { label: 'Importieren' }, en: { label: 'Import' } },
  },
};
export const Ghost = {
  args: { kind: 'ghost' },
  parameters: {
    text: { de: ['Zurückhaltend'], en: ['Quiet'] },
    samples: { de: { label: 'Mehr anzeigen' }, en: { label: 'Show more' } },
  },
};
export const Large = {
  args: { kind: 'primary lg' },
  parameters: {
    text: {
      de: ['Groß', 'Für den einen Schritt, zu dem eine Seite der Website einlädt.'],
      en: ['Large', 'For the one step a page of the website invites to.'],
    },
    samples: { de: { label: 'Auf die Warteliste' }, en: { label: 'Join the waitlist' } },
  },
};
export const Danger = {
  args: { kind: 'danger', icon: 'trash-2' },
  parameters: {
    text: { de: ['Löschen'], en: ['Deleting'] },
    samples: { de: { label: 'Löschen' }, en: { label: 'Delete' } },
  },
};
export const Disabled = {
  parameters: { text: { de: ['Gesperrt'], en: ['Disabled'] } },
  args: { disabled: true },
  play: async ({ canvas, args }) => {
    canvas.getByRole('button').click();
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};
export const IconOnly = {
  parameters: { text: { de: ['Nur Symbol'], en: ['Icon only'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<div class="sb-row">
      <${IconBtn} n="pencil" label=${t('Umbenennen', 'Rename')} /><${IconBtn}
        n="trash-2"
        label=${t('Löschen', 'Delete')}
      /><${IconBtn} n="x" label=${t('Schließen', 'Close')} disabled=${true} />
    </div>`;
  },
};
