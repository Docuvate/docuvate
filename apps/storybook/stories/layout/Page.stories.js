// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Btn, Head, Seg, Switch } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';

export default {
  title: 'Layout/Page',
  parameters: {
    docs: {
      description: {
        component:
          'A page starts with one title, a sentence and its actions. Settings are rows: what it is, what it does, the control.',
      },
    },
  },
};

export const HeaderAndRows = {
  render: () =>
    html`<div><${Head} title="Einstellungen" text="Sprache, Aussehen und Erinnerungen."><${Btn} kind="primary" icon="check">Speichern</${Btn}></${Head}>
      <div class="rows">
        <div class="row"><div><b>Darstellung</b><small>„System“ folgt Ihrem Gerät.</small></div><${Seg} label="Darstellung" value="system" set=${() => {}} items=${[
          ['light', 'Hell'],
          ['dark', 'Dunkel'],
          ['system', 'System'],
        ]} /></div>
        <div class="row"><div><b>Erinnerung</b><small>Eine Woche vor jeder Frist, per E-Mail.</small></div><${Switch} on=${true} set=${() => {}} label="Erinnerung" /></div>
      </div></div>`,
};
