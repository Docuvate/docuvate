// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ArrowRight, BellRing, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { LandingContent } from '../content/types';

/** Date in the sample contract. */
const SAMPLE = '2027-03-31';
/** Docuvate reminds this many days before a notice deadline (see the deadline reminders of the API). */
const REMIND_DAYS = 14;
const DAY = 86_400_000;

type Step = 'ask' | 'edit' | 'done';

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);

function validDate(iso: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso) && iso >= '2000-01-01' && !Number.isNaN(+utc(iso));
}

function Month({ day, remind, locale }: { day: Date; remind: Date; locale: string }) {
  const year = day.getUTCFullYear();
  const month = day.getUTCMonth();
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'narrow', timeZone: 'UTC' });
  const cells: ReactNode[] = [];
  // 5 January 2026 is a Monday.
  for (let i = 0; i < 7; i += 1)
    cells.push(<b key={`w${i}`}>{weekday.format(new Date(Date.UTC(2026, 0, 5 + i)))}</b>);
  for (let i = 0; i < offset; i += 1) cells.push(<i key={`o${i}`} />);
  for (let d = 1; d <= count; d += 1) {
    const time = Date.UTC(year, month, d);
    const mark = time === +day ? 'is-day' : time === +remind ? 'is-remind' : undefined;
    cells.push(
      <span key={d} className={mark}>
        {d}
      </span>
    );
  }
  return (
    <div className="lp-month" aria-hidden="true">
      {cells}
    </div>
  );
}

/**
 * One question from the app, to try on a sample contract. It shows the document, the question and the
 * date rather than the app window, so a new interface does not make it wrong.
 */
export function HeroDemo({
  demo,
  locale,
  betaPath,
  children,
}: {
  demo: LandingContent['demo'];
  locale: 'de' | 'en';
  betaPath: string;
  children: ReactNode;
}) {
  const [step, setStep] = useState<Step>('ask');
  const [value, setValue] = useState(SAMPLE);
  const input = useRef<HTMLInputElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const touched = useRef(false);

  // Keyboard focus follows the step, but never on page load.
  useEffect(() => {
    if (!touched.current) return;
    if (step === 'edit') input.current?.focus();
    else result.current?.focus({ preventScroll: true });
  }, [step]);

  const go = (next: Step) => {
    touched.current = true;
    setStep(next);
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (validDate(value)) go('done');
  };

  const intl = locale === 'de' ? 'de-DE' : 'en-GB';
  const date = (d: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(intl, { timeZone: 'UTC', ...options }).format(d);
  const long: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
  const day = utc(validDate(value) ? value : SAMPLE);
  const remind = new Date(+day - REMIND_DAYS * DAY);
  const { paper } = demo;

  return (
    <div className={`lp-demo is-${step}`}>
      <div className="lp-paper">
        <strong className="lp-paper-from">{paper.from}</strong>
        <small>{paper.address}</small>
        <p className="lp-paper-title">{paper.title}</p>
        <dl>
          {paper.rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="lp-paper-head">{paper.clauseTitle}</p>
        <p>{paper.before}</p>
        <p>
          <mark>{paper.clause}</mark>
        </p>
        <p>{paper.after}</p>
        <span className="lp-scan" aria-hidden="true" />
      </div>

      <section className="lp-ask" aria-label={demo.label} aria-live="polite">
        <small className="lp-ask-tag">{demo.label}</small>
        {step === 'done' ? (
          <>
            <h2 ref={result} tabIndex={-1}>
              {demo.doneTitle}
            </h2>
            <p>
              {demo.field}: <strong>{date(day, { weekday: 'long', ...long })}</strong>
            </p>
            <Month day={day} remind={remind} locale={intl} />
            <p className="lp-ask-remind">
              <BellRing size={16} aria-hidden="true" />
              {demo.remind.replace('{date}', date(remind, { day: 'numeric', month: 'long' }))}
            </p>
            {value !== SAMPLE ? <p>{demo.corrected}</p> : null}
            <div className="lp-ask-actions">
              <Link className="btn btn-primary landing-btn-primary" to={betaPath}>
                {demo.cta}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="lp-ask-again"
                onClick={() => {
                  setValue(SAMPLE);
                  go('ask');
                }}
              >
                <RotateCcw size={15} aria-hidden="true" />
                {demo.again}
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 ref={result} tabIndex={-1}>
              {demo.question}
            </h2>
            {step === 'edit' ? (
              <form className="lp-ask-actions" onSubmit={save}>
                <label htmlFor="demo-date">{demo.field}</label>
                <input
                  id="demo-date"
                  ref={input}
                  type="date"
                  required
                  min="2000-01-01"
                  max="2099-12-31"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                />
                <button type="submit" className="btn btn-primary landing-btn-primary">
                  {demo.save}
                </button>
              </form>
            ) : (
              <>
                <p className="lp-ask-value">
                  {date(day, { day: '2-digit', month: '2-digit', year: 'numeric' })}
                </p>
                <p>{demo.reason}</p>
                <div className="lp-ask-actions">
                  <button
                    type="button"
                    className="btn btn-primary landing-btn-primary"
                    onClick={() => go('done')}
                  >
                    {demo.yes}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => go('edit')}>
                    {demo.change}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </section>
      {children}
    </div>
  );
}
