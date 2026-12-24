// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Seg, Switch } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { useState } from 'react';
import { expect } from 'storybook/test';

const DOC = [
  'Turning something on, or picking one of a few.',
  '',
  '| Control | Use it for |',
  '| --- | --- |',
  '| `Switch` | A setting that takes effect at once |',
  '| Checkbox | A choice inside a form, saved with it |',
  '| `Seg` | Two to four views or options of the same thing |',
  '| `select` | More options than fit side by side |',
].join('\n');

export default {
  title: 'Forms/Choice',
  parameters: {
    docs: {
      description: {
        component: DOC,
      },
    },
  },
};

function SwitchDemo({ start = false, disabled }) {
  const [on, set] = useState(start);
  return html`<${Switch} on=${on} set=${set} disabled=${disabled} label="Erinnerung per E-Mail" />`;
}
function SegDemo() {
  const [value, set] = useState('list');
  return html`<${Seg}
    label="Ansicht"
    value=${value}
    set=${set}
    items=${[
      ['list', 'Liste'],
      ['folders', 'Ordner'],
      ['calendar', 'Kalender'],
    ]}
  />`;
}

export const OnOff = {
  render: () => html`<${SwitchDemo} />`,
  play: async ({ canvas, userEvent }) => {
    const box = canvas.getByRole('switch');
    await userEvent.click(box);
    await expect(box).toHaveAttribute('aria-checked', 'true');
  },
};
export const OnOffDisabled = {
  render: () => html`<${SwitchDemo} start=${true} disabled=${true} />`,
};
export const Segmented = {
  render: () => html`<${SegDemo} />`,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Ordner' }));
    await expect(canvas.getByRole('button', { name: 'Ordner' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(canvas.getByRole('button', { name: 'Liste' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  },
};
export const Checkbox = {
  render: () =>
    html`<label class="sb-row"
      ><input type="checkbox" defaultChecked=${true} />Auch Unterordner durchsuchen</label
    >`,
};
