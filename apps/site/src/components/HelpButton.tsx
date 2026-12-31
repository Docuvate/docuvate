// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { CircleHelp, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { help, type HelpKind } from '../content/help';
import { useLocale } from '../context/LocaleContext';
import { RichText } from '../lib/richText';
import { track } from '../lib/stats';

/** Docuvate Cloud (EE) sends the message by mail to hello@docuvate.de and stores nothing. */
const FEEDBACK_URL =
  (import.meta.env['VITE_FEEDBACK_URL'] as string | undefined) ??
  'https://app.docuvate.de/api/v1/public/feedback';

const KINDS: HelpKind[] = ['question', 'idea', 'bug'];

/** The button at the bottom right of every page, and its panel. */
export function HelpButton() {
  const { locale } = useLocale();
  const c = help[locale === 'en' ? 'en' : 'de'];
  const { pathname } = useLocation();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<HelpKind>('question');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const button = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // What was typed stays when the panel closes; a sent message does not.
  const close = () => {
    setOpen(false);
    if (status !== 'sending') setStatus('idle');
    button.current?.focus();
  };
  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open, status === 'done']);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const website = String(new FormData(e.currentTarget).get('website') ?? '');
    setStatus('sending');
    try {
      const res = await fetch(FEEDBACK_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind, message, email, page: pathname, locale, website }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus('done');
      setMessage('');
      track('help_sent');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="help" onKeyDown={(e) => (e.key === 'Escape' && open ? close() : undefined)}>
      {open ? (
        <section className="help-panel" id={`${id}-panel`} aria-labelledby={`${id}-title`}>
          <header>
            <h2 id={`${id}-title`} ref={heading} tabIndex={-1}>
              {c.title}
            </h2>
            <button type="button" className="icon" aria-label={c.close} onClick={close}>
              <X size={20} aria-hidden />
            </button>
          </header>
          {status === 'done' ? (
            <p role="status">
              {c.done} {email ? `${c.reply} ${email}.` : null}
            </p>
          ) : (
            <form onSubmit={submit}>
              <p>
                <RichText text={c.lead} />
              </p>
              <fieldset>
                <legend>{c.legend}</legend>
                {KINDS.map((k) => (
                  <label key={k} className={kind === k ? 'is-on' : ''}>
                    <input
                      type="radio"
                      name="kind"
                      checked={kind === k}
                      onChange={() => setKind(k)}
                    />
                    {c.kinds[k]}
                  </label>
                ))}
              </fieldset>
              <label htmlFor={`${id}-message`}>
                {c.message[kind]}
                <textarea
                  className="input"
                  id={`${id}-message`}
                  rows={4}
                  required
                  maxLength={4000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </label>
              <label htmlFor={`${id}-email`}>
                {c.email} {kind === 'question' ? '' : c.optional}
                <input
                  className="input"
                  id={`${id}-email`}
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required={kind === 'question'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <div className="lp-wl-hp" aria-hidden="true">
                <input name="website" tabIndex={-1} autoComplete="off" />
              </div>
              {status === 'error' ? (
                <p className="help-error" role="alert">
                  {c.error}
                </p>
              ) : null}
              <button className="btn primary" disabled={status === 'sending'}>
                {status === 'sending' ? c.sending : c.submit}
              </button>
              <small>
                <RichText text={c.note} />
              </small>
            </form>
          )}
        </section>
      ) : null}
      <button
        type="button"
        ref={button}
        className="help-button"
        aria-label={c.button}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => {
          if (open) return close();
          track('help_open');
          setOpen(true);
        }}
      >
        <img src="/mascot/mascot-base-480.webp" alt="" width={480} height={480} />
        <CircleHelp className="help-mark" size={22} aria-hidden />
        <span className="help-bubble" aria-hidden="true">
          {c.bubble}
        </span>
      </button>
    </div>
  );
}
