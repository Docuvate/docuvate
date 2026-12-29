// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { openRows } from '@docuvate/web-next/src/editor/review.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { ReviewList } from '@docuvate/web-next/src/screens/editor/Review.js';
import { useState } from 'react';
import { expect, fn } from 'storybook/test';

const FIELDS = [
  {
    key: 'sum',
    label: 'Gesamtbetrag',
    type: 'text',
    value: '84,20 €',
    raw: '84,20 €',
    conf: 0.4,
    st: 'extracted',
  },
  { key: 'iban', label: 'IBAN', type: 'text', value: null, st: 'missing', optional: true },
  { key: 'day', label: 'Rechnungsdatum', type: 'date', value: null, st: 'missing' },
];
const SUGGESTIONS = [{ id: '1', fieldKey: 'iban', value: 'DE00 0000 0000 0000 0000 00' }];

export default {
  title: 'Patterns/Review values',
};

function Review({ decide }) {
  const [rows, setRows] = useState(() => openRows(FIELDS, SUGGESTIONS, (key) => key));
  return html`<${ReviewList}
    rows=${rows}
    decide=${async (row, yes) => {
      decide(row.f.key, yes);
      setRows((all) => all.filter((x) => x !== row));
    }}
    show=${() => {}}
    correct=${async (row, text) => {
      decide(row.f.key, text);
      setRows((all) => all.filter((x) => x !== row));
      return true;
    }}
    mark=${() => {}}
  />`;
}

export const Values = {
  args: { decide: fn() },
  parameters: { text: { de: ['Offene Werte'], en: ['Open values'] } },
  render: ({ decide }) => html`<${Review} decide=${decide} />`,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Bestätigen: Gesamtbetrag' }));
    await expect(args.decide).toHaveBeenCalledWith('sum', true);
    const next = await canvas.findByRole('button', { name: 'Übernehmen: IBAN' });
    await expect(next).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Korrigieren: IBAN' }));
    const input = canvas.getByRole('textbox', { name: 'IBAN' });
    await userEvent.clear(input);
    await userEvent.type(input, 'DE11{enter}');
    await expect(args.decide).toHaveBeenCalledWith('iban', 'DE11');
  },
};
