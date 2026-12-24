// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Btn, Head, Seg, Switch } from '@docuvate/web-next/src/components/kit.js';
import { html } from '@docuvate/web-next/src/lib/html.js';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Layout/Page',
};

export const HeaderAndRows = {
  parameters: { text: { de: ['Kopf und Einstellungen'], en: ['Header and settings'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<div><${Head} title=${t('Einstellungen', 'Settings')} text=${t('Sprache, Aussehen und Erinnerungen.', 'Language, appearance and reminders.')}><${Btn} kind="primary" icon="check">${t('Speichern', 'Save')}</${Btn}></${Head}>
      <div class="rows">
        <div class="row"><div><b>${t('Darstellung', 'Appearance')}</b><small>${t('„System“ folgt Ihrem Gerät.', '“System” follows your device.')}</small></div><${Seg} label=${t('Darstellung', 'Appearance')} value="system" set=${() => {}} items=${[
          ['light', t('Hell', 'Light')],
          ['dark', t('Dunkel', 'Dark')],
          ['system', 'System'],
        ]} /></div>
        <div class="row"><div><b>${t('Erinnerung', 'Reminder')}</b><small>${t('Eine Woche vor jeder Frist, per E-Mail.', 'One week before every deadline, by email.')}</small></div><${Switch} on=${true} set=${() => {}} label=${t('Erinnerung', 'Reminder')} /></div>
      </div></div>`;
  },
};
