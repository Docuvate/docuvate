// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { DateField } from '@docuvate/web-next/src/components/dateField.js';
import { Field } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { expect, fn, screen, waitFor } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Forms/Date field',
  parameters: {
    controls: { disable: false },
    samples: { de: { label: 'Rechnungsdatum' }, en: { label: 'Invoice date' } },
  },
  render: (args) =>
    html`<div style=${{ maxWidth: '360px' }}><${Field} label=${args.label}><${DateField} ...${args} /></${Field}></div>`,
  args: { label: undefined, value: '2026-12-10', error: undefined, disabled: false, set: fn() },
  argTypes: {
    label: {
      control: 'text',
      text: { de: 'Name für Screenreader', en: 'Name for screen readers' },
    },
    value: {
      control: 'text',
      text: { de: 'ISO-Datum oder leer', en: 'ISO date or empty' },
    },
    error: {
      control: 'text',
      text: { de: 'Steht unter dem Feld', en: 'Shown below the field' },
    },
    disabled: { control: 'boolean', text: { de: 'Nicht bedienbar', en: 'Not usable' } },
    set: {
      control: false,
      text: {
        de: 'Läuft bei jeder Änderung: ISO-Datum, leer oder null',
        en: 'Runs with every change: ISO date, empty or null',
      },
    },
    commit: {
      control: false,
      text: {
        de: 'Läuft, wenn die Eingabe fertig ist, für Stellen, die sofort speichern',
        en: 'Runs once an entry is finished, for places that save at once',
      },
    },
  },
};

const field = (canvas, globals) =>
  canvas.getByRole('textbox', { name: words({ globals })('Rechnungsdatum', 'Invoice date') });

export const Typing = {
  parameters: { text: { de: ['Datum'], en: ['Date'] } },
  play: async ({ canvas, userEvent, args, globals }) => {
    const input = field(canvas, globals);
    await userEvent.clear(input);
    await userEvent.type(input, '31012027');
    await expect(args.set).toHaveBeenLastCalledWith('2027-01-31', '31.01.2027');
    await userEvent.tab();
    await userEvent.tab();
    await expect(input).toHaveValue('31.01.2027');
  },
};

export const Picking = {
  parameters: {
    text: {
      de: ['Kalender', 'Pfeiltasten wechseln den Tag, Bild auf und ab den Monat.'],
      en: ['Calendar', 'Arrow keys change the day, Page Up and Page Down the month.'],
    },
  },
  play: async ({ canvas, userEvent, args, globals }) => {
    const input = field(canvas, globals);
    await userEvent.click(canvas.getByRole('button', { name: /Kalender öffnen/ }));
    const day = (name) => screen.getByRole('gridcell', { name });
    await waitFor(() => expect(day('Donnerstag, 10. Dezember 2026')).toHaveFocus());
    await userEvent.keyboard('{PageDown}{ArrowDown}');
    await expect(day('Sonntag, 17. Januar 2027')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.set).toHaveBeenLastCalledWith('2027-01-17', '17.01.2027');
    await expect(input).toHaveValue('17.01.2027');
    await userEvent.click(canvas.getByRole('button', { name: /Kalender öffnen/ }));
    await userEvent.keyboard('{Escape}');
    await expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: /Kalender öffnen/ }));
    await waitFor(() => expect(day('Sonntag, 17. Januar 2027')).toHaveFocus());
  },
};

export const NotADate = {
  parameters: {
    text: {
      de: ['Kein Datum', 'Das Feld prüft die Eingabe beim Verlassen und sagt, was erwartet wird.'],
      en: ['Not a date', 'The field checks the entry when you leave it and says what it expects.'],
    },
  },
  args: { value: '' },
  play: async ({ canvas, userEvent, args, globals }) => {
    await userEvent.type(field(canvas, globals), '31.02.2027');
    await expect(args.set).toHaveBeenLastCalledWith(null, '31.02.2027');
    await userEvent.click(document.body);
    await expect(await canvas.findByRole('alert')).toHaveTextContent('kein gültiges Datum');
  },
};

export const Disabled = {
  parameters: { text: { de: ['Gesperrt'], en: ['Disabled'] } },
  args: { disabled: true },
};
