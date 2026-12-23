// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ArrowRight, CalendarPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useLocale } from '../context/LocaleContext';
import {
  daysBetween,
  lastNoticeDay,
  localToday,
  noticeCalendar,
  type NoticeUnit,
} from '../lib/noticeDeadline';

const TEXT = {
  de: {
    eyebrow: 'Kostenloses Werkzeug',
    title: 'Bis wann muss ich kündigen?',
    lead: 'Vertragsende und Kündigungsfrist eintragen. Sie sehen sofort den letzten Tag, an dem Ihre Kündigung ankommen muss.',
    name: 'Vertrag (optional)',
    namePlaceholder: 'Zum Beispiel Stromvertrag',
    end: 'Vertrag endet am',
    notice: 'Kündigungsfrist',
    unit: 'Einheit',
    units: { days: 'Tage', weeks: 'Wochen', months: 'Monate' },
    empty: 'Tragen Sie das Vertragsende ein. Es steht meist bei „Laufzeit“ im Vertrag.',
    arrives: 'Die Kündigung muss spätestens ankommen am',
    left: (n: number) => (n === 1 ? 'Noch 1 Tag.' : `Noch ${n} Tage.`),
    today: 'Das ist heute.',
    past: 'Dieser Tag ist schon vorbei. Sehen Sie im Vertrag nach, um wie lange er sich verlängert, und rechnen Sie mit dem neuen Ende.',
    weekend:
      'Der Tag fällt auf ein Wochenende. Kündigen Sie lieber einige Tage früher, denn die Frist verlängert sich nicht unbedingt bis Montag.',
    calendar: 'In den Kalender',
    event: (name: string) => `Letzter Kündigungstag: ${name || 'Vertrag'}`,
    eventText: (end: string) =>
      `Bis heute muss die Kündigung angekommen sein. Der Vertrag endet am ${end}.`,
    privacy: 'Gerechnet wird in Ihrem Browser. Ihre Angaben verlassen ihn nicht.',
    howTitle: 'So wird gerechnet',
    how: 'Es zählt der Tag, an dem die Kündigung ankommt, nicht der Tag, an dem Sie sie abschicken. Endet ein Vertrag am 30. Juni und beträgt die Frist drei Monate, muss sie bis zum 31. März da sein.',
    limitsTitle: 'Wann das nicht reicht',
    limits:
      'Für Wohnungen, Arbeitsverträge und Verträge, die sich schon verlängert haben, gelten oft eigene Regeln. Im Zweifel zählt, was im Vertrag und im Gesetz steht. Der Rechner ersetzt keine Rechtsberatung.',
    ctaTitle: 'Und die anderen Verträge?',
    cta: 'Docuvate liest Kündigungsfristen aus Ihren Verträgen und erinnert Sie rechtzeitig.',
    ctaButton: 'Docuvate kennenlernen',
  },
  en: {
    eyebrow: 'Free tool',
    title: 'When do I have to give notice?',
    lead: 'Enter the end of the contract and the notice period. You see the last day on which your notice must arrive.',
    name: 'Contract (optional)',
    namePlaceholder: 'For example electricity',
    end: 'Contract ends on',
    notice: 'Notice period',
    unit: 'Unit',
    units: { days: 'days', weeks: 'weeks', months: 'months' },
    empty: 'Enter the end of the contract. You usually find it near “term”.',
    arrives: 'Your notice must arrive no later than',
    left: (n: number) => (n === 1 ? '1 day left.' : `${n} days left.`),
    today: 'That is today.',
    past: 'This day has passed. Check in the contract how long it is extended, then use the new end.',
    weekend:
      'This day is on a weekend. Give notice a few days earlier: the period is not necessarily extended to Monday.',
    calendar: 'Add to calendar',
    event: (name: string) => `Last day to give notice: ${name || 'contract'}`,
    eventText: (end: string) =>
      `Your notice must have arrived by today. The contract ends on ${end}.`,
    privacy: 'Calculated in your browser. What you enter does not leave it.',
    howTitle: 'How it is calculated',
    how: 'What counts is the day the notice arrives, not the day you send it. If a contract ends on 30 June with three months’ notice, it must arrive by 31 March. The tool follows German rules.',
    limitsTitle: 'When this is not enough',
    limits:
      'Homes, employment contracts and contracts that were already extended often follow their own rules. If in doubt, the contract and the law decide. This tool is not legal advice.',
    ctaTitle: 'What about your other contracts?',
    cta: 'Docuvate reads notice periods from your contracts and reminds you in time.',
    ctaButton: 'Get to know Docuvate',
  },
};

export function NoticeToolPage() {
  const { locale, localizePath } = useLocale();
  const t = TEXT[locale];
  const [name, setName] = useState('');
  const [end, setEnd] = useState('');
  const [amount, setAmount] = useState('3');
  const [unit, setUnit] = useState<NoticeUnit>('months');

  const day = /^\d+$/.test(amount) ? lastNoticeDay(end, Number(amount), unit) : null;
  const format = (iso: string, weekday = false) =>
    new Intl.DateTimeFormat(locale === 'de' ? 'de-DE' : 'en-GB', {
      ...(weekday ? { weekday: 'long' } : {}),
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${iso}T00:00:00Z`));
  const left = day ? daysBetween(localToday(), day) : 0;
  const weekend = day ? [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay()) : false;

  const download = () => {
    if (!day) return;
    const ics = noticeCalendar({
      day,
      title: t.event(name.trim()),
      description: t.eventText(format(end)),
    });
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = locale === 'de' ? 'kuendigungsfrist.ics' : 'notice-period.ics';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="site-container notice-tool">
      <p className="schemas-kicker">{t.eyebrow}</p>
      <h1>{t.title}</h1>
      <p className="notice-tool-lead">{t.lead}</p>
      <div className="notice-tool-panel">
        <form className="notice-tool-form" onSubmit={(e) => e.preventDefault()}>
          <label>
            {t.end}
            <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>
          <div className="notice-tool-period">
            <label>
              {t.notice}
              <input
                type="number"
                min={0}
                max={3650}
                step={1}
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <label>
              {t.unit}
              <select value={unit} onChange={(e) => setUnit(e.target.value as NoticeUnit)}>
                {(['days', 'weeks', 'months'] as const).map((u) => (
                  <option key={u} value={u}>
                    {t.units[u]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            {t.name}
            <input
              type="text"
              maxLength={80}
              placeholder={t.namePlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        </form>
        <div className="notice-tool-result" aria-live="polite">
          {day ? (
            <>
              <p>{t.arrives}</p>
              <p className="notice-tool-day">{format(day, true)}</p>
              <p>{left > 0 ? t.left(left) : left === 0 ? t.today : t.past}</p>
              {weekend && left >= 0 ? <p className="notice-tool-hint">{t.weekend}</p> : null}
              {left >= 0 ? (
                <button type="button" className="btn btn-primary" onClick={download}>
                  <CalendarPlus size={18} aria-hidden />
                  {t.calendar}
                </button>
              ) : null}
            </>
          ) : (
            <p>{t.empty}</p>
          )}
        </div>
      </div>
      <p className="notice-tool-privacy">{t.privacy}</p>
      <div className="notice-tool-notes">
        <section>
          <h2>{t.howTitle}</h2>
          <p>{t.how}</p>
        </section>
        <section>
          <h2>{t.limitsTitle}</h2>
          <p>{t.limits}</p>
        </section>
      </div>
      <section className="notice-tool-cta">
        <h2>{t.ctaTitle}</h2>
        <p>{t.cta}</p>
        <Link className="btn btn-secondary" to={localizePath('/')}>
          {t.ctaButton}
          <ArrowRight size={18} aria-hidden />
        </Link>
      </section>
    </div>
  );
}
