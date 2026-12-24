// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Ask, Btn, Dialog, Field } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { useState } from 'react';
import { expect, fn, screen, waitFor } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

const run = fn();

/** A trigger and what it opens, so closing and the way back to the trigger can be tried. */
function Demo({ t, children, start = true }) {
  const [open, set] = useState(start);
  return html`<div><${Btn} onClick=${() => set(true)}>${t('Öffnen', 'Open')}</${Btn}>${open ? children(() => set(false)) : null}</div>`;
}

export default {
  title: 'Overlays/Dialog',
  parameters: {
    docs: {
      story: { inline: false, height: '420px' },
    },
  },
};

const form = (t, drawer) => (close) =>
  html`<${Dialog} title=${t('Neuer Ordner', 'New folder')} drawer=${drawer} onClose=${close} foot=${html`<${Btn} onClick=${close}>${t('Abbrechen', 'Cancel')}</${Btn}><${Btn} kind="primary" onClick=${close}>${t('Anlegen', 'Create')}</${Btn}>`}><${Field} label="Name"><input /></${Field}></${Dialog}>`;

export const Form = {
  parameters: { text: { de: ['Etwas anlegen'], en: ['Creating something'] } },
  render: (_, context) =>
    html`<${Demo} t=${words(context)}>${form(words(context), false)}</${Demo}>`,
  play: async () => {
    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveFocus());
  },
};
export const Drawer = {
  parameters: { text: { de: ['Einzelheiten am Rand'], en: ['Details at the side'] } },
  render: (_, context) =>
    html`<${Demo} t=${words(context)}>${form(words(context), true)}</${Demo}>`,
};
export const EscapeCloses = {
  parameters: {
    text: {
      de: ['Öffnen und schließen', 'Nach Escape liegt der Fokus wieder auf der Schaltfläche.'],
      en: ['Opening and closing', 'After Escape the focus is back on the button.'],
    },
  },
  render: (_, context) =>
    html`<${Demo} t=${words(context)} start=${false}>${form(words(context), false)}</${Demo}>`,
  play: async ({ canvas, userEvent, globals }) => {
    const trigger = canvas.getByRole('button', { name: words({ globals })('Öffnen', 'Open') });
    await userEvent.click(trigger);
    await screen.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await expect(trigger).toHaveFocus();
  },
};
export const ConfirmDelete = {
  parameters: {
    text: {
      de: ['Vor dem Löschen fragen', 'Die Schaltfläche wiederholt, was passieren wird.'],
      en: ['Asking before deleting', 'The button repeats what will happen.'],
    },
  },
  render: (_, context) => {
    const t = words(context);
    return html`<${Demo} t=${t}>${(close) => html`<${Ask} onClose=${close} o=${{ title: t('Ordner löschen', 'Delete folder'), cta: t('Ordner löschen', 'Delete folder'), text: t('Die Dokumente darin bleiben erhalten.', 'The documents in it are kept.'), run }} />`}</${Demo}>`;
  },
  play: async ({ globals }) => {
    const name = words({ globals })('Ordner löschen', 'Delete folder');
    await expect(await screen.findByRole('dialog', { name })).toBeVisible();
    await expect(run).not.toHaveBeenCalled();
  },
};
