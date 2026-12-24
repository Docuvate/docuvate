// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Btn, IconBtn } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { expect, fn } from 'storybook/test';

const DOC = [
  'Starts one action.',
  '',
  '**When to use:** saving, creating, opening a dialog. At most one `primary` button per page or dialog.',
  '',
  '**Not for:** going to another page (use a link with the class `btn`), turning something on or off (`Switch`), or choosing a view (`Seg`).',
  '',
  '- Name the action: „Ordner löschen“, not „OK“.',
  '- `danger solid` appears only in the last step before something is deleted.',
  '- An icon alone needs a `label`. It is read aloud and shown as a tooltip.',
].join('\n');

export default {
  title: 'Forms/Button',
  parameters: { controls: { disable: false }, docs: { description: { component: DOC } } },
  render: ({ label, ...args }) => html`<${Btn} ...${args}>${label}</${Btn}>`,
  args: { label: 'Speichern', kind: '', icon: '', disabled: false, onClick: fn() },
  argTypes: {
    kind: {
      control: 'select',
      options: ['', 'primary', 'ghost', 'danger', 'danger solid'],
      description:
        'At most one `primary` per page or dialog. `danger solid` only in the last step before something is deleted.',
    },
    icon: { control: 'text', description: 'Name of a Lucide icon' },
    label: { control: 'text', description: 'A verb, or a noun with a verb: „Schema öffnen“' },
  },
};

export const Default = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Speichern' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};
export const Primary = { args: { kind: 'primary' } };
export const WithIcon = { args: { icon: 'upload', label: 'Importieren' } };
export const Ghost = { args: { kind: 'ghost', label: 'Mehr anzeigen' } };
export const Danger = { args: { kind: 'danger', icon: 'trash-2', label: 'Löschen' } };
export const Disabled = {
  args: { disabled: true },
  play: async ({ canvas, args }) => {
    canvas.getByRole('button').click();
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};
/** An icon alone always needs a label; it is also the tooltip. */
export const IconOnly = {
  render: () =>
    html`<div class="sb-row">
      <${IconBtn} n="pencil" label="Umbenennen" /><${IconBtn}
        n="trash-2"
        label="Löschen"
      /><${IconBtn} n="x" label="Schließen" disabled=${true} />
    </div>`,
};
