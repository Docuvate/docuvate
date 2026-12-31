// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Select } from '@docuvate/web-next/src/components/select.js';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { track } from '../lib/stats';
import type { LandingContent } from '../content/types';

/** Docuvate Cloud (EE) stores sign-ups and sends the double opt-in mail. */
const WAITLIST_URL =
  (import.meta.env['VITE_WAITLIST_URL'] as string | undefined) ??
  'https://app.docuvate.de/api/v1/public/waitlist';

type Status = 'idle' | 'sending' | 'done' | 'error' | 'tooMany';
type Notice = 'confirmed' | 'removed' | 'invalid' | null;

export function WaitlistForm({
  form,
  locale,
  privacyPath,
}: {
  form: LandingContent['beta']['form'];
  locale: 'de' | 'en';
  privacyPath: string;
}) {
  const id = useId();
  const [kind, setKind] = useState<'private' | 'company'>('company');
  const [volume, setVolume] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [notice, setNotice] = useState<Notice>(null);

  // Return from the confirmation or removal link (?waitlist=…).
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get('waitlist');
    if (v === 'confirmed' || v === 'removed' || v === 'invalid') setNotice(v);
    if (v === 'confirmed') track('waitlist_confirmed');
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (k: string) => String(data.get(k) ?? '').trim();
    setStatus('sending');
    try {
      const res = await fetch(WAITLIST_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email: text('email'),
          name: text('name'),
          kind,
          company: kind === 'company' ? text('company') : '',
          volume,
          useCase: text('useCase'),
          consent: data.get('consent') === 'on',
          locale,
          source: document.referrer ? new URL(document.referrer).hostname.slice(0, 200) : '',
          website: text('website'),
        }),
      });
      if (res.status === 202) track('waitlist_sent');
      setStatus(res.status === 202 ? 'done' : res.status === 429 ? 'tooMany' : 'error');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'done') {
    return (
      <p className="lp-wl-msg lp-wl-ok" role="status">
        {form.done}
      </p>
    );
  }

  return (
    <form className="lp-wl" data-docuvate-theme="dark" onSubmit={submit} onChange={() => track('waitlist_start')} noValidate={false}>
      {notice ? (
        <p
          className={`lp-wl-msg${notice === 'invalid' ? ' lp-wl-err' : ' lp-wl-ok'}`}
          role="status"
        >
          {form[notice]}
        </p>
      ) : null}
      <div className="lp-wl-row">
        <label htmlFor={`${id}-email`}>
          {form.email} *
          <input
            className="input"
            id={`${id}-email`}
            name="email"
            type="email"
            required
            autoComplete="email"
            maxLength={254}
          />
        </label>
        <label htmlFor={`${id}-name`}>
          {form.name}
          <input
            className="input"
            id={`${id}-name`}
            name="name"
            autoComplete="name"
            maxLength={120}
          />
        </label>
      </div>
      <fieldset className="lp-wl-kind">
        <legend>{form.kindLegend}</legend>
        {(['company', 'private'] as const).map((k) => (
          <label key={k} className={kind === k ? 'is-on' : ''}>
            <input
              type="radio"
              name="kind"
              value={k}
              checked={kind === k}
              onChange={() => setKind(k)}
            />
            {k === 'company' ? form.kindCompany : form.kindPrivate}
          </label>
        ))}
      </fieldset>
      <div className="lp-wl-row">
        {kind === 'company' ? (
          <label htmlFor={`${id}-company`}>
            {form.company}
            <input
              className="input"
              id={`${id}-company`}
              name="company"
              autoComplete="organization"
              maxLength={160}
            />
          </label>
        ) : null}
        <label htmlFor={`${id}-volume`}>
          {form.volume}
          <Select
            id={`${id}-volume`}
            aria-label={form.volume}
            locale={locale}
            value={volume}
            set={setVolume}
            options={form.volumeOptions.map((o) => [o.value, o.label])}
          />
        </label>
      </div>
      <label htmlFor={`${id}-use`}>
        {form.useCase}
        <textarea
          className="input"
          id={`${id}-use`}
          name="useCase"
          rows={3}
          maxLength={1000}
          placeholder={form.useCasePlaceholder}
        />
      </label>
      <div className="lp-wl-hp" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <label className="lp-wl-consent">
        <input type="checkbox" name="consent" required />
        <span>
          {form.consentBefore}
          <Link to={privacyPath}>{form.consentLink}</Link>
          {form.consentAfter}
        </span>
      </label>
      {status === 'error' || status === 'tooMany' ? (
        <p className="lp-wl-msg lp-wl-err" role="alert">
          {status === 'error' ? form.error : form.tooMany}
        </p>
      ) : null}
      <button className="btn primary lg" disabled={status === 'sending'}>
        {status === 'sending' ? form.sending : form.submit}
      </button>
    </form>
  );
}
