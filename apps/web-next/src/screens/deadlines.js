// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Calendar of payments and deadlines: month, week or list. Dates come from the documents. */
import { useEffect, useState } from 'react';

import { api } from '../api/client.js';
import { DateField } from '../components/dateField.js';
import {
  Btn,
  Dialog,
  Dot,
  Empty,
  Field,
  Head,
  IconBtn,
  Menu,
  Page,
  Seg,
  Switch,
} from '../components/kit.js';
import { Note } from '../components/parts.js';
import { BASE, html } from '../lib/html.js';
import { nav } from '../lib/router.js';
import {
  addDays,
  addMonths,
  daysBetween,
  dueText,
  showDate,
  showMoney,
  today,
  weekStart,
} from '../lib/values.js';
import { useApp } from '../state/context.js';
import { activeSchemas, dates, mayEdit } from '../state/model.js';
import { DOCS_CRUMB, Views } from './documents.js';

const DRAG = 'text/x-docuvate-date';
const KINDS = [
  ['pay', 'Zahlungen', 'var(--dv-color-accent-fill)'],
  ['term', 'Fristen', 'var(--dv-color-inbox)'],
];
const kindOf = (e) => (e.role === 'due' ? 'pay' : 'term');
const colorOf = (e) => KINDS.find(([k]) => k === kindOf(e))[2];

/** Reminders by e-mail as the API keeps them, null until loaded, and a way to change them. */
export function useReminders() {
  const { A } = useApp();
  const [st, setSt] = useState(null);
  useEffect(() => {
    api('/deadline-reminders')
      .then(setSt)
      .catch(() => {});
  }, []);
  const save = async (body) => {
    try {
      const next = await api('/deadline-reminders', { method: 'PUT', body });
      setSt(next);
      A.toast(
        body.enabled === undefined
          ? 'Gespeichert.'
          : next.enabled
            ? `Erinnerungen gehen an ${next.email}.`
            : 'Erinnerungen sind aus.'
      );
    } catch (e) {
      A.toast(e.message);
    }
  };
  return [st, save];
}

/** One e-mail per day when a deadline comes near, at the morning of the person's time zone. */
function ReminderSwitch() {
  const [st, save] = useReminders();
  if (!st) return null;
  return html`<span
    class="lab"
    title=${st.mailConfigured ? '' : 'Diese Installation kann keine E-Mails senden.'}
    ><${Switch}
      on=${st.enabled}
      disabled=${!st.mailConfigured}
      set=${(enabled) => save({ enabled })}
      label="Per E-Mail erinnern"
    />Per E-Mail erinnern</span
  >`;
}

/** The private calendar link of this person: its state, null until loaded, and what can be done. */
export function useCalendarFeed() {
  const { A } = useApp();
  const [st, setSt] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api('/calendar-feed')
      .then(setSt)
      .catch((e) => setSt({ error: e.message }));
  }, []);
  const create = async () => {
    setBusy(true);
    try {
      setSt(await api('/calendar-feed', { method: 'POST' }));
    } catch (e) {
      A.toast(e.message);
    } finally {
      setBusy(false);
    }
  };
  const revoke = async () => {
    setBusy(true);
    try {
      await api('/calendar-feed', { method: 'DELETE' });
      setSt({ url: null, createdAt: null, lastFetchedAt: null });
      A.toast('Kalender-Link widerrufen.');
    } catch (e) {
      A.toast(e.message);
    } finally {
      setBusy(false);
    }
  };
  return { st, busy, create, revoke };
}

export function CalendarFeedDialog({ feed, onClose }) {
  const { A } = useApp();
  const { st, busy, create, revoke } = feed;
  const fmtTs = (t) =>
    new Date(t).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
  const select = (e) => e.target.select();
  return html`<${Dialog} title="Im eigenen Kalender abonnieren" onClose=${onClose}><p>Ihre Fristen erscheinen in einem Kalender Ihrer Wahl und aktualisieren sich von selbst.</p>${
    !st
      ? html`<p class="soft">Wird geladen …</p>`
      : st.error
        ? html`<${Note} tone="err">${st.error}</${Note}>`
        : st.url
          ? html`<${Field} label="Kalender-Link"><input readOnly value=${st.url} onFocus=${select} /></${Field}><div class="btns"><${Btn} kind="primary" icon="copy" onClick=${() => A.copy(st.url, 'Link')}>Link kopieren</${Btn}><a class="btn" href=${st.url.replace(/^https?:/, 'webcal:')}>In Kalender-App öffnen</a></div><p class="soft">Der Link wird nur jetzt angezeigt. Wer ihn hat, sieht Titel, Daten und Beträge Ihrer Fristen, aber keine Dateien.</p>`
          : st.createdAt
            ? html`<p>Ein Link ist aktiv seit ${fmtTs(st.createdAt)}. ${st.lastFetchedAt ? `Zuletzt abgerufen ${fmtTs(st.lastFetchedAt)}.` : 'Noch nie abgerufen.'}</p><p class="soft">Ein neuer Link macht den alten ungültig.</p><div class="btns"><${Btn} icon="refresh-cw" disabled=${busy} onClick=${create}>Neuen Link erzeugen</${Btn}><${Btn} kind="danger" disabled=${busy} onClick=${revoke}>Widerrufen</${Btn}></div>`
            : html`<${Btn} kind="primary" icon="link" disabled=${busy} onClick=${create}>Privaten Link erzeugen</${Btn}>`
  }</${Dialog}>`;
}

export function Deadlines() {
  const { S, A } = useApp();
  const now = today();
  const [mode, setMode] = useState(innerWidth < 760 ? 'list' : 'month');
  const [cursor, setCursor] = useState(now);
  const [hidden, setHidden] = useState([]);
  const [open, setOpen] = useState(null);
  const [over, setOver] = useState(null);
  const feed = useCalendarFeed();
  const [feedOpen, setFeedOpen] = useState(false);
  const all = dates(S);
  const shown = all.filter((e) => !hidden.includes(kindOf(e)));
  const selected = all.find((e) => e.id === open);
  const start = mode === 'week' ? weekStart(cursor) : weekStart(addMonths(cursor, 0));
  const last = addDays(addMonths(cursor, 1), -1);
  const count = mode === 'week' ? 7 : Math.ceil((daysBetween(start, last) + 1) / 7) * 7;
  const days = Array.from({ length: count }, (_, i) => addDays(start, i));
  const title =
    mode === 'week'
      ? `${showDate(days[0], { day: 'numeric', month: 'short' })} bis ${showDate(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}`
      : showDate(cursor, { month: 'long', year: 'numeric' });
  const step = (d) => setCursor(mode === 'week' ? addDays(cursor, 7 * d) : addMonths(cursor, d));
  const entry = (e) =>
    html`<button
      type="button"
      key=${e.id}
      class=${`ev ${kindOf(e)}${e.sure ? '' : ' maybe'}`}
      draggable=${mayEdit(S, e.doc)}
      title=${`${e.name}: ${e.doc.title}`}
      onDragStart=${(x) => {
        x.dataTransfer.setData(DRAG, e.id);
        x.dataTransfer.effectAllowed = 'move';
      }}
      onClick=${() => setOpen(e.id)}
    >
      <b>${e.doc.title}</b
      >${mode === 'week' ? html`<span>${e.name}${e.amount ? ' · ' + showMoney(e.amount.v, e.amount.cur) : ''}</span>` : null}
    </button>`;
  /** Dropping an entry on another day corrects the date in its document. */
  const drop = (day) => ({
    onDragOver: (x) => {
      if (![...x.dataTransfer.types].includes(DRAG)) return;
      x.preventDefault();
      setOver(day);
    },
    onDragLeave: () => setOver(null),
    onDrop: (x) => {
      const e = all.find((y) => y.id === x.dataTransfer.getData(DRAG));
      setOver(null);
      if (!e) return;
      x.preventDefault();
      if (e.date !== day) A.decide(e.doc.id, e.key, 'correct', showDate(day));
    },
  });
  const day = (d) => {
    const entries = shown.filter((e) => e.date === d);
    const cap = mode === 'week' ? 99 : 2;
    const cls = [
      'day',
      mode === 'month' && d.slice(0, 7) !== cursor.slice(0, 7) && 'out',
      d === now && 'today',
      over === d && 'over',
    ];
    return html`<div key=${d} class=${cls.filter(Boolean).join(' ')} ...${drop(d)}>
      <span class="dn num">${Number(d.slice(8))}</span>${entries.slice(0, cap).map(entry)}${
        entries.length > cap
          ? html`<button
              type="button"
              class="lnk"
              onClick=${() => {
                setCursor(d);
                setMode('week');
              }}
            >
              ${entries.length - cap} weitere
            </button>`
          : null
      }
    </div>`;
  };
  const upcoming = shown.filter((e) => e.date >= addDays(now, -14));
  // Schemas from before roles existed: their dates cannot appear here until a role is set.
  const noRole = activeSchemas(S).filter(
    (s) =>
      S.docs.some((d) => d.schema === s.id) &&
      s.fields.some((f) => f.type === 'date') &&
      !s.fields.some((f) => f.type === 'date' && f.role)
  );
  return html`<${Page} cls="cal-p" crumbs=${[DOCS_CRUMB, { t: 'Kalender' }]}><${Head} title="Kalender" text="Zahlungen und Fristen aus Ihren Dokumenten"><${Views} on="deadlines" /></${Head}>
    <div class="bar-t">${mode === 'list' ? null : html`<${IconBtn} n="chevron-left" label="Zurück" onClick=${() => step(-1)} /><${Btn} onClick=${() => setCursor(now)}>Heute</${Btn}><${IconBtn} n="chevron-right" label="Weiter" onClick=${() => step(1)} /><h2 class="cal-t">${title}</h2>`}<span class="grow"></span>
      ${KINDS.map(([k, l, c]) => html`<button type="button" key=${k} class="cchip" aria-pressed=${!hidden.includes(k)} onClick=${() => setHidden(hidden.includes(k) ? hidden.filter((x) => x !== k) : [...hidden, k])}><${Dot} c=${c} />${l}</button>`)}
      <${ReminderSwitch} /><${Seg} label="Kalenderansicht" value=${mode} set=${setMode} items=${[
        ['month', 'Monat'],
        ['week', 'Woche'],
        ['list', 'Liste'],
      ]} /><${Menu} label="Weitere Aktionen" items=${[{ t: 'Im eigenen Kalender abonnieren …', icon: 'calendar-plus', run: () => setFeedOpen(true) }]} width=${270} /></div>
    ${noRole.map(
      (s) =>
        html`<${Note} key=${s.id}>Die Datumsfelder im Schema „${s.name}“ haben noch keine Rolle, deshalb fehlen sie hier.
            <a href=${BASE + 'schema/' + s.id}>Rolle festlegen</a></${Note}>`
    )}
    <div class="cal-w">${
      mode !== 'list'
        ? html`<div class=${'cal ' + (mode === 'week' ? 'woche' : 'monat')}>
            ${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => html`<span key=${d} class="wd">${d}</span>`)}${days.map(day)}
          </div>`
        : upcoming.length
          ? html`<div class="rows box0">
              ${upcoming.map(
                (e) =>
                  html`<button type="button" key=${e.id} class="row" onClick=${() => setOpen(e.id)}>
                    <time class="num">${showDate(e.date)}</time><${Dot} c=${colorOf(e)} />
                    <div>
                      <b>${e.doc.title}</b
                      ><small
                        >${e.name}${e.sure ? '' : ', noch unsicher'} · ${dueText(e.date)}</small
                      >
                    </div>
                    ${e.amount ? html`<b class="num">${showMoney(e.amount.v, e.amount.cur)}</b>` : null}
                  </button>`
              )}
            </div>`
          : html`<${Empty} icon="calendar-days" title="Keine Einträge"><p>Fristen entstehen aus Datumsfeldern mit einer Rolle wie „Fälligkeit“ oder „Kündbar bis“.</p></${Empty}>`
    }</div>
    ${selected ? html`<${Entry} key=${selected.id} e=${selected} onClose=${() => setOpen(null)} />` : null}${feedOpen ? html`<${CalendarFeedDialog} feed=${feed} onClose=${() => setFeedOpen(false)} />` : null}</${Page}>`;
}

function Entry({ e, onClose }) {
  const { S, A } = useApp();
  const [date, setDate] = useState(e.date);
  const editable = mayEdit(S, e.doc);
  const same = date === e.date;
  const save = () => {
    if (same) A.decide(e.doc.id, e.key, 'confirm');
    else A.decide(e.doc.id, e.key, 'correct', showDate(date));
    onClose();
  };
  return html`<${Dialog} drawer title=${e.name} onClose=${onClose} foot=${html`<${Btn} onClick=${() => {
    onClose();
    nav(`doc/${e.doc.id}/${e.key}`);
  }}>Dokument öffnen</${Btn}>${editable ? html`<${Btn} kind="primary" disabled=${!date || (same && e.sure)} onClick=${save}>${same && !e.sure ? 'Stimmt so' : 'Datum speichern'}</${Btn}>` : null}`}>
    <h3>${e.doc.title}</h3><p class="soft">${dueText(e.date)}${e.amount ? ' · ' + showMoney(e.amount.v, e.amount.cur) : ''}</p>${e.sure ? null : html`<${Note} icon="circle-alert">Docuvate ist sich bei diesem Datum nicht sicher.</${Note}>`}
    <${Field} label="Datum"><${DateField} label="Datum" value=${date} set=${setDate} disabled=${!editable} /></${Field}></${Dialog}>`;
}
