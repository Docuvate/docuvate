// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Toast } from '@docuvate/web-next/src/components/parts.js';
import { html } from '@docuvate/web-next/src/lib/html.js';
import { expect, fn } from 'storybook/test';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Information/Message',
};

const undo = fn();
const close = fn();

export const Undo = {
  parameters: { text: { de: ['Mit Rückweg'], en: ['With a way back'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<div class="sb-row">
      <${Toast}
        text=${t('Label „Steuer“ gelöscht.', 'Label “Tax” deleted.')}
        undoLabel=${t('Rückgängig', 'Undo')}
        closeLabel=${t('Meldung schließen', 'Close message')}
        undo=${undo}
        close=${close}
      />
    </div>`;
  },
  play: async ({ canvas, userEvent, globals }) => {
    const name = words({ globals })('Rückgängig', 'Undo');
    await userEvent.click(canvas.getByRole('button', { name }));
    await expect(undo).toHaveBeenCalled();
    await expect(close).toHaveBeenCalled();
  },
};
export const Done = {
  parameters: { text: { de: ['Nur zur Bestätigung'], en: ['Confirmation only'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<div class="sb-row">
      <${Toast}
        text=${t('Gespeichert.', 'Saved.')}
        closeLabel=${t('Meldung schließen', 'Close message')}
        close=${close}
      />
    </div>`;
  },
};
