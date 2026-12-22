// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Deadlines calendar, reminders, calendar feed. */
import { DEADLINE_REMIND_DAYS, SCHEMA_FIELD_ROLE_LABELS } from '@docuvate/contracts';
import { Fragment, useEffect, useState } from 'react';

import { api } from '../api/client.js';
import { Topbar } from '../components/shell.js';
import { Toggle } from '../components/ui.js';
import { fmtDate, fmtMoney, fmtNum } from '../lib/format.js';
import { BASE, Icon, html } from '../lib/html.js';
import { useApp } from '../state/context.js';

/* Fristen: dated values with a date role across all schemas, as month calendar and list. */
const isoOf = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const MONTHS = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
];

const daysUntil = (iso) =>
  Math.round(
    (Date.parse(iso + 'T00:00:00') - Date.parse(isoOf(new Date()) + 'T00:00:00')) / 86400000
  );

const dueLabel = (n) =>
  n === 0
    ? 'heute'
    : n === 1
      ? 'morgen'
      : n === -1
        ? 'gestern'
        : n < 0
          ? `vor ${-n} Tagen`
          : `in ${n} Tagen`;

const amountText = (a) =>
  a
    ? (a.currency ? fmtMoney(a.value, a.currency) : fmtNum(a.value, 2)) +
      (a.role === 'receivable' ? ' erwartet' : '')
    : '';

function DeadlineItem({ d, compact }) {
  const n = daysUntil(d.date);
  return html`<a class=${'dl-item' + (compact ? ' compact' : '') + (d.confirmed ? '' : ' open')} href=${BASE + 'doc/' + d.documentId} title=${`${SCHEMA_FIELD_ROLE_LABELS[d.role]} · ${d.documentTitle}${d.confirmed ? '' : ' · noch nicht bestätigt'}`}>
    <span class=${'dl-dot r-' + d.role}></span>
    <span class="dl-main"><b>${SCHEMA_FIELD_ROLE_LABELS[d.role]}</b> ${d.documentTitle}${compact ? null : html`<span class="muted"> · ${d.schemaName}</span>`}</span>
    ${compact ? null : html`<span class="num dl-amt">${amountText(d.amount)}</span>`}
    ${d.confirmed || compact ? null : html`<span class="badge b-warn" title="Von Docuvate erkannt, noch nicht bestätigt">unsicher</span>`}
    ${compact ? null : html`<span class=${'muted num dl-when' + (n < 0 ? ' past' : n <= 14 ? ' soon' : '')}>${fmtDate(d.date)} · ${dueLabel(n)}</span>`}
  </a>`;
}

/* E-mail reminders: one daily digest when a deadline's lead time starts (see DEADLINE_REMIND_DAYS). */
function ReminderToggle() {
  const { A } = useApp();
  const [st, setSt] = useState(null);
  useEffect(() => {
    api('/deadline-reminders')
      .then(setSt)
      .catch(() => setSt(null));
  }, []);
  if (!st) return null;
  const lead = Object.entries(DEADLINE_REMIND_DAYS)
    .filter(([r]) => r !== 'deadline' && r !== 'appointment')
    .map(([r, d]) => `${SCHEMA_FIELD_ROLE_LABELS[r]} ${d} Tage`)
    .join(', ');
  const title = st.mailConfigured
    ? `Eine Mail an ${st.email ?? 'dich'}, sobald eine Frist näher rückt (${lead} vorher).`
    : 'Diese Instanz kann keine E-Mails senden.';
  const set = async (v) => {
    try {
      const next = await api('/deadline-reminders', { method: 'PUT', body: { enabled: v } });
      setSt(next);
      A.toast(
        next.enabled ? `Erinnerungen gehen an ${next.email}.` : 'Erinnerungen ausgeschaltet.'
      );
    } catch (e) {
      A.toast(e.message);
    }
  };
  return html`<span title=${title} style=${{ display: 'inline-flex', alignItems: 'center', gap: 8, opacity: st.mailConfigured ? 1 : 0.6 }}><${Toggle} on=${st.enabled} set=${st.mailConfigured ? set : () => {}} label="Erinnerung per E-Mail" /><span>Erinnerung per E-Mail</span></span>`;
}

function CalendarFeedDialog({ onClose }) {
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
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(st.url);
      A.toast('Link kopiert.');
    } catch {
      A.toast('Kopieren nicht möglich. Bitte den Link markieren und kopieren.');
    }
  };
  const fmtTs = (t) =>
    new Date(t).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
  return html`<div class="scrim" onMouseDown=${(e) => e.target === e.currentTarget && onClose()}><div class="palette" role="dialog" aria-modal="true" aria-label="Fristen im Kalender abonnieren" style=${{ padding: 18, maxWidth: 560 }}>
    <div style=${{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}><${Icon} n="calendar-plus" /><b style=${{ fontSize: 15 }}>Im eigenen Kalender abonnieren</b><button class="icon-btn" style=${{ marginLeft: 'auto' }} aria-label="Schließen" onClick=${onClose}><${Icon} n="x" /></button></div>
    <p class="muted" style=${{ marginTop: 0 }}>Deine Fristen erscheinen in Google Kalender, Outlook oder Apple Kalender und aktualisieren sich von selbst, wenn du Werte bestätigst oder korrigierst.</p>
    ${
      !st
        ? html`<p class="muted">Wird geladen …</p>`
        : st.error
          ? html`<p class="err">${st.error}</p>`
          : st.url
            ? html`
      <div class="form-row" style=${{ gridTemplateColumns: '1fr' }}><input class="input num" readonly value=${st.url} onFocus=${(e) => e.target.select()} aria-label="Kalender-Link" /></div>
      <div style=${{ display: 'flex', gap: 8, margin: '8px 0 12px' }}><button class="btn primary" onClick=${copy}><${Icon} n="copy" s=${14} />Link kopieren</button><a class="btn" href=${st.url.replace(/^https?:/, 'webcal:')}><${Icon} n="calendar" s=${14} />In Kalender-App öffnen</a></div>
      <p class="muted" style=${{ fontSize: 12 }}>Der Link wird nur jetzt angezeigt. Wer ihn hat, sieht deine Fristen (Titel, Daten, Beträge, keine Dateien). Einfügen: Google Kalender → „Weitere Kalender“ → „Per URL“; Outlook → „Kalender hinzufügen“ → „Aus dem Internet“; Apple → „Ablage“ → „Neues Kalenderabonnement“.</p>`
            : st.createdAt
              ? html`
      <p>Ein Kalender-Link ist aktiv seit ${fmtTs(st.createdAt)}. ${st.lastFetchedAt ? `Zuletzt abgerufen ${fmtTs(st.lastFetchedAt)}.` : 'Noch nie abgerufen.'}</p>
      <p class="muted" style=${{ fontSize: 12 }}>Den Link selbst zeigen wir aus Sicherheitsgründen nur beim Erstellen. Ein neuer Link macht den alten ungültig.</p>
      <div style=${{ display: 'flex', gap: 8 }}><button class="btn" disabled=${busy} onClick=${create}><${Icon} n="refresh-cw" s=${14} />Neuen Link erzeugen</button><button class="btn danger" disabled=${busy} onClick=${revoke}><${Icon} n="link-2-off" s=${14} />Widerrufen</button></div>`
              : html`<button class="btn primary" disabled=${busy} onClick=${create}><${Icon} n="link" s=${14} />Privaten Kalender-Link erzeugen</button>`
    }
  </div></div>`;
}

export function Deadlines() {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [data, setData] = useState(null);
  const [upcoming, setUpcoming] = useState(null);
  const [unreadable, setUnreadable] = useState([]);
  const [allLater, setAllLater] = useState(false);
  const [feedOpen, setFeedOpen] = useState(false);
  const { S } = useApp();
  const first = month;
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const gridStart = new Date(first);
  gridStart.setDate(first.getDate() - ((first.getDay() + 6) % 7));
  const gridEnd = new Date(last);
  gridEnd.setDate(last.getDate() + (6 - ((last.getDay() + 6) % 7)));
  useEffect(() => {
    setData(null);
    api(`/deadlines?from=${isoOf(gridStart)}&to=${isoOf(gridEnd)}`)
      .then(setData)
      .catch((e) => setData({ error: e.message, items: [] }));
  }, [month.getTime()]);
  useEffect(() => {
    const t = new Date();
    const to = new Date(t);
    to.setDate(t.getDate() + 1080);
    const from = new Date(t);
    from.setDate(t.getDate() - 14);
    api(`/deadlines?from=${isoOf(from)}&to=${isoOf(to)}`)
      .then((r) => {
        setUpcoming(r.items);
        setUnreadable(r.unreadable ?? []);
      })
      .catch(() => setUpcoming([]));
  }, []);
  const byDay = {};
  for (const d of data?.items ?? []) (byDay[d.date] ||= []).push(d);
  const days = [];
  for (let d = new Date(gridStart); d <= gridEnd; d.setDate(d.getDate() + 1))
    days.push(new Date(d));
  const today = isoOf(new Date());
  const shift = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const overdue = (upcoming ?? []).filter((d) => d.date < today);
  const horizon = new Date();
  horizon.setDate(horizon.getDate() + 90);
  const next = (upcoming ?? []).filter((d) => d.date >= today && d.date <= isoOf(horizon));
  const later = (upcoming ?? []).filter((d) => d.date > isoOf(horizon));
  // Schemas made before roles existed: their dates cannot appear here until a role is set.
  const noRole = S.schemas.filter(
    (x) =>
      x.active &&
      x.docs &&
      x.fields.some((y) => y.apiType === 'date') &&
      !x.fields.some((y) => y.apiType === 'date' && y.role)
  );
  const empty =
    upcoming &&
    upcoming.length === 0 &&
    !unreadable.length &&
    data &&
    !data.error &&
    data.items.length === 0;
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: 'Fristen' }]} />
  <div class="content"><div class="pad">
    <div class="ph"><div><h1>Fristen</h1><p>Fälligkeiten, Kündigungsfristen und Termine aus allen Dokumenten. Welche Felder hier erscheinen, legt ihre Rolle im Schema fest.</p></div>
      <div class="act"><${ReminderToggle} /><button class="btn" onClick=${() => setFeedOpen(true)}><${Icon} n="calendar-plus" />Im Kalender abonnieren</button></div></div>
    ${noRole.map((x) => html`<div key=${x.id} class="reason" style=${{ marginBottom: 10 }}><${Icon} n="info" /><span>Die Datumsfelder im Schema „${x.name}“ haben noch keine Rolle, deshalb fehlen sie hier. <a href=${BASE + 'schema/' + x.id}>Rolle festlegen</a></span></div>`)}
    ${unreadable.map((d) => html`<div key=${d.documentId + d.fieldKey} class="reason" style=${{ marginBottom: 10 }}><${Icon} n="triangle-alert" c="var(--warn)" /><span>${d.fieldLabel} in „${d.documentTitle}“ ist kein eindeutiges Datum: „${d.text}“. <a href=${BASE + 'doc/' + d.documentId + '/' + d.fieldKey}>Wert korrigieren</a></span></div>`)}
    ${
      empty
        ? html`<div class="empty"><div class="ico"><${Icon} n="calendar-clock" s=${22} /></div><h3>Noch keine Fristen</h3><p>Fristen entstehen aus Datumsfeldern mit einer Rolle wie „Fällig am“ oder „Kündbar bis“. Die Vorlagen für Rechnungen, Verträge, Versicherungen und Abos bringen sie mit.</p><a class="btn primary" href=${BASE + 'marketplace'}>Zum Marktplatz</a></div>`
        : html`
    <div class="dl-wrap">
      <section class="card dl-cal" aria-label="Monatskalender">
        <div class="dl-head"><button class="icon-btn" aria-label="Voriger Monat" onClick=${() => shift(-1)}><${Icon} n="chevron-left" /></button><b>${MONTHS[month.getMonth()]} ${month.getFullYear()}</b><button class="icon-btn" aria-label="Nächster Monat" onClick=${() => shift(1)}><${Icon} n="chevron-right" /></button><button class="btn sm ghost" style=${{ marginLeft: 'auto' }} onClick=${() => {
          const d = new Date();
          setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
        }}>Heute</button></div>
        ${data?.error ? html`<p class="err">${data.error}</p>` : null}
        <div class="dl-grid" role="grid">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((w) => html`<div key=${w} class="dl-wd" role="columnheader">${w}</div>`)}
          ${days.map((d) => {
            const iso = isoOf(d);
            const items = byDay[iso] || [];
            return html`<div key=${iso} role="gridcell" class=${'dl-day' + (d.getMonth() !== month.getMonth() ? ' out' : '') + (iso === today ? ' today' : '')}><span class="dl-n num">${d.getDate()}</span>${items.slice(0, 3).map((x) => html`<${DeadlineItem} key=${x.documentId + x.fieldKey} d=${x} compact />`)}${items.length > 3 ? html`<span class="muted" style=${{ fontSize: 11 }}>+${items.length - 3} weitere</span>` : null}</div>`;
          })}
        </div>
      </section>
      <section class="card dl-list" aria-label="Nächste Fristen">
        ${overdue.length ? html`<h3>Überfällig (14 Tage)</h3>${overdue.map((d) => html`<${DeadlineItem} key=${d.documentId + d.fieldKey} d=${d} />`)}` : null}
        <h3>Nächste 90 Tage</h3>
        ${!upcoming ? html`<p class="muted">Wird geladen …</p>` : next.length ? next.map((d) => html`<${DeadlineItem} key=${d.documentId + d.fieldKey} d=${d} />`) : html`<p class="muted">Keine Fristen in den nächsten 90 Tagen.</p>`}
        ${later.length ? html`<h3>Später</h3>${(allLater ? later : later.slice(0, 8)).map((d) => html`<${DeadlineItem} key=${d.documentId + d.fieldKey} d=${d} />`)}${later.length > 8 && !allLater ? html`<button class="btn sm ghost" onClick=${() => setAllLater(true)}>Alle ${later.length} zeigen</button>` : null}` : null}
      </section>
    </div>`
    }
  </div></div>
  ${feedOpen && html`<${CalendarFeedDialog} onClose=${() => setFeedOpen(false)} />`}
  </${Fragment}>`;
}
