// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Field } from '@docuvate/web-next/src/components/kit.js';
import { NumberField } from '@docuvate/web-next/src/components/numberField.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { useState } from 'react';
import { expect, fn } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

function Own({ value: first, set, label, ...args }) {
  const [value, setValue] = useState(first);
  return html`<${Field} label=${label}><${NumberField} ...${args} value=${value} set=${(v) => {
    setValue(v);
    set(v);
  }} /></${Field}>`;
}

export default {
  title: 'Forms/Number field',
  parameters: {
    controls: { disable: false },
    samples: {
      de: { label: 'Dauer', unit: ['Jahr', 'Jahre'] },
      en: { label: 'Duration', unit: ['year', 'years'] },
    },
  },
  render: (args) => html`<${Own} key=${String(args.value)} ...${args} />`,
  args: { label: undefined, unit: undefined, value: 10, min: 1, max: 99, disabled: false, set: fn() },
  argTypes: {
    label: { control: 'text', text: { de: 'Name des Feldes', en: 'Name of the field' } },
    value: {
      control: 'number',
      text: { de: 'Zahl, Infinity oder null', en: 'Number, Infinity or null' },
    },
    unit: {
      control: false,
      text: { de: 'Wort oder [Einzahl, Mehrzahl]', en: 'Word or [one, many]' },
    },
    min: { control: 'number', text: { de: 'Kleinster Wert', en: 'Smallest value' } },
    max: { control: 'number', text: { de: 'Größter Wert', en: 'Largest value' } },
    unlimited: {
      control: 'text',
      text: { de: 'Name der Wahl ohne Grenze', en: 'Name of the choice without a limit' },
    },
    disabled: { control: 'boolean', text: { de: 'Nicht bedienbar', en: 'Not usable' } },
    set: {
      control: false,
      text: {
        de: 'Läuft bei jeder Änderung; null, solange die Eingabe nicht passt',
        en: 'Runs with every change; null while the entry does not fit',
      },
    },
  },
};

const field = (canvas, globals) =>
  canvas.getByRole('spinbutton', { name: new RegExp(words({ globals })('Dauer', 'Duration')) });

export const Typing = {
  parameters: {
    text: { de: ['Zahl mit Einheit'], en: ['Number with its unit'] },
  },
  play: async ({ canvas, userEvent, args, globals }) => {
    const input = field(canvas, globals);
    await userEvent.clear(input);
    await userEvent.type(input, '6');
    await expect(args.set).toHaveBeenLastCalledWith(6);
    await userEvent.keyboard('{ArrowUp}{PageUp}');
    await expect(args.set).toHaveBeenLastCalledWith(17);
    await userEvent.click(canvas.getByRole('button', { name: /^Weniger/ }));
    await expect(input).toHaveValue('16');
  },
};

export const Unlimited = {
  parameters: {
    text: {
      de: ['Mit „Unbegrenzt“', 'Die Zahl bleibt stehen und gilt wieder, sobald man die Wahl aufhebt.'],
      en: ['With “unlimited”', 'The number stays and counts again once the choice is taken back.'],
    },
    samples: { de: { unlimited: 'Unbegrenzt' }, en: { unlimited: 'Unlimited' } },
  },
  play: async ({ canvas, userEvent, args, globals }) => {
    const toggle = canvas.getByRole('button', {
      name: words({ globals })('Unbegrenzt', 'Unlimited'),
    });
    await userEvent.click(toggle);
    await expect(args.set).toHaveBeenLastCalledWith(Infinity);
    await expect(field(canvas, globals)).toBeDisabled();
    await userEvent.click(toggle);
    await expect(args.set).toHaveBeenLastCalledWith(10);
    await userEvent.click(toggle);
  },
};

export const OutOfRange = {
  parameters: {
    text: {
      de: ['Passt nicht', 'Das Feld sagt beim Verlassen, was möglich ist.'],
      en: ['Does not fit', 'The field says what is possible when you leave it.'],
    },
  },
  play: async ({ canvas, userEvent, args, globals }) => {
    const input = field(canvas, globals);
    await userEvent.clear(input);
    await userEvent.type(input, '120');
    await expect(args.set).toHaveBeenLastCalledWith(null);
    await userEvent.click(document.body);
    await expect(await canvas.findByRole('alert')).toHaveTextContent('1 bis 99');
  },
};
