// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* What each person sets for themselves: appearance, time zone, reminders and the calendar link. */
import { Fragment, useState } from 'react';

import { Btn, Seg, Switch } from '../../components/kit.js';
import { Select } from '../../components/select.js';
import { utcOffset } from '../../lib/format.js';
import { html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';
import { CalendarFeedDialog, useCalendarFeed, useReminders } from '../deadlines.js';
import { Row } from './row.js';

const DEADLINES = 'Zeigt nur Fristen aus Dokumenten, die Sie sehen dürfen.';

export function General() {
  const { S, A } = useApp();
  const [reminders, save] = useReminders();
  const feed = useCalendarFeed();
  const [open, setOpen] = useState(false);
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zones = reminders
    ? [...new Set([device, reminders.timeZone, ...Intl.supportedValuesOf('timeZone')])]
    : [];
  const newLink = async () => {
    await feed.create();
    setOpen(true);
  };
  return html`<${Fragment}>
    <${Row} n="Darstellung" d="„System“ folgt der Einstellung Ihres Geräts."><${Seg} label="Darstellung" value=${S.theme} set=${A.setTheme} items=${[
      ['light', 'Hell'],
      ['dark', 'Dunkel'],
      ['system', 'System'],
    ]} /></${Row}>
    ${
      reminders &&
      html`<${Fragment}>
        <${Row} n="Zeitzone" d="Erinnerungen kommen morgens nach dieser Uhr."><${Select} aria-label="Zeitzone" value=${reminders.timeZone} set=${(timeZone) => save({ timeZone })} options=${zones.map((z) => [z, `${z.replace(/_/g, ' ')} (${utcOffset(z)}${z === device ? ', dieses Gerät' : ''})`])} /></${Row}>
        <div class="section-t">Fristen</div>
        <${Row} n="Per E-Mail erinnern" d=${reminders.mailConfigured ? `Eine E-Mail am Tag an ${reminders.email}, wenn eine Frist näher rückt.` : 'Diese Installation kann keine E-Mails senden.'}><${Switch} on=${reminders.enabled} disabled=${!reminders.mailConfigured} set=${(enabled) => save({ enabled })} label="Per E-Mail erinnern" /></${Row}>
      </${Fragment}>`
    }
    ${
      feed.st &&
      !feed.st.error &&
      html`<${Row} n="Im eigenen Kalender abonnieren" d=${feed.st.createdAt ? 'Ihr Link ist aktiv. ' + DEADLINES : 'Für Outlook, Google oder Apple Kalender. ' + DEADLINES}><div class="sacts">${
        feed.st.createdAt
          ? html`<${Btn} kind="sm" disabled=${feed.busy} onClick=${() => A.ask('Neuen Link erzeugen?', 'Der alte Link gilt dann nicht mehr. Tragen Sie den neuen im Kalender ein.', newLink, 'Neuen Link erzeugen')}>Neuer Link</${Btn}><${Btn} kind="sm danger" disabled=${feed.busy} onClick=${() => A.ask('Kalender-Link widerrufen?', 'Kalender, die ihn benutzen, bekommen keine Fristen mehr.', feed.revoke, 'Widerrufen')}>Widerrufen</${Btn}>`
          : html`<${Btn} kind="sm" icon="link" disabled=${feed.busy} onClick=${newLink}>Link erzeugen</${Btn}>`
      }</div></${Row}>`
    }
    ${open && html`<${CalendarFeedDialog} feed=${feed} onClose=${() => setOpen(false)} />`}
  </${Fragment}>`;
}
