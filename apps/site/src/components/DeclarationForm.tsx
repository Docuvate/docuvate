// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { cloudOffer, type DeclarationKind } from '../content/cloudOffer';
import { useLocale } from '../context/LocaleContext';

/** Docuvate Cloud stores the declaration and mails the receipt. */
const DECLARATIONS_URL =
  (import.meta.env['VITE_DECLARATIONS_URL'] as string | undefined) ??
  'https://app.docuvate.de/api/v1/public/contract/declarations';

type Receipt = { receivedAt: string; summary: string[] };
type Failure = 'invalid' | 'tooMany' | 'error';

/** Withdrawal (§ 356a BGB) or cancellation (§ 312k BGB) without signing in. */
export function DeclarationForm({ kind }: { kind: DeclarationKind }) {
  const { locale, localizePath } = useLocale();
  const c = cloudOffer[locale].form;
  const id = useId();
  const [extraordinary, setExtraordinary] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (k: string) => String(data.get(k) ?? '').trim();
    setSending(true);
    setFailure(null);
    try {
      const res = await fetch(DECLARATIONS_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          kind,
          name: text('name'),
          email: text('email'),
          contract: text('contract'),
          ...(kind === 'cancellation' ? { extraordinary } : {}),
          ...(extraordinary ? { reason: text('reason') } : {}),
          ...(text('endsOn') ? { endsOn: text('endsOn') } : {}),
          website: text('website'),
        }),
      });
      if (res.status === 201) setReceipt((await res.json()) as Receipt);
      else setFailure(res.status === 400 ? 'invalid' : res.status === 429 ? 'tooMany' : 'error');
    } catch {
      setFailure('error');
    } finally {
      setSending(false);
    }
  }

  if (receipt) {
    const when = new Date(receipt.receivedAt).toLocaleString(locale === 'de' ? 'de-DE' : 'en-GB', {
      dateStyle: 'long',
      timeStyle: 'medium',
      timeZone: 'Europe/Berlin',
    });
    const received = `${c.receivedAt} ${when}`;
    const file = [c[kind].done, received, ...receipt.summary].join('\n');
    return (
      <div className="declaration-done" role="status">
        <p>
          <strong>{c[kind].done}</strong>
          <br />
          {received}
        </p>
        <ul lang="de">
          {receipt.summary.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p>{c.receipt}</p>
        <a
          className="btn"
          download={`docuvate-${DOWNLOAD_NAMES[kind]}.txt`}
          href={`data:text/plain;charset=utf-8,${encodeURIComponent(file)}`}
        >
          {c.save}
        </a>
      </div>
    );
  }

  return (
    <form className="lp-wl declaration-form" onSubmit={submit}>
      <label htmlFor={`${id}-name`}>
        {c.name} *
        <input
          className="input"
          id={`${id}-name`}
          name="name"
          required
          autoComplete="name"
          maxLength={120}
        />
      </label>
      <label htmlFor={`${id}-email`}>
        {c.email} *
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
      <label htmlFor={`${id}-contract`}>
        {c.contract} *
        <input
          className="input"
          id={`${id}-contract`}
          name="contract"
          required
          maxLength={200}
          aria-describedby={`${id}-contract-hint`}
        />
        <small id={`${id}-contract-hint`}>{c.contractHint}</small>
      </label>
      {kind === 'cancellation' ? (
        <>
          <fieldset className="lp-wl-kind">
            <legend>{c.kind}</legend>
            {[false, true].map((value) => (
              <label key={String(value)} className={extraordinary === value ? 'is-on' : ''}>
                <input
                  type="radio"
                  name="type"
                  checked={extraordinary === value}
                  onChange={() => setExtraordinary(value)}
                />
                {value ? c.extraordinary : c.ordinary}
              </label>
            ))}
          </fieldset>
          {extraordinary ? (
            <label htmlFor={`${id}-reason`}>
              {c.reason} *
              <textarea
                className="input"
                id={`${id}-reason`}
                name="reason"
                rows={3}
                required
                maxLength={1000}
              />
            </label>
          ) : null}
          <label htmlFor={`${id}-ends`}>
            {c.endsOn}
            <input
              className="input"
              id={`${id}-ends`}
              name="endsOn"
              type="date"
              aria-describedby={`${id}-ends-hint`}
            />
            <small id={`${id}-ends-hint`}>{c.endsOnHint}</small>
          </label>
        </>
      ) : null}
      <div className="lp-wl-hp" aria-hidden="true">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="declaration-note">
        {c.required} {c.privacyBefore}
        <Link to={localizePath('/datenschutz')}>{c.privacyLink}</Link>.
      </p>
      {failure ? (
        <p className="lp-wl-msg declaration-error" role="alert">
          {c[failure]}
        </p>
      ) : null}
      <button className="btn primary lg" disabled={sending}>
        {sending ? c.sending : c[kind].submit}
      </button>
    </form>
  );
}

const DOWNLOAD_NAMES: Record<DeclarationKind, string> = {
  withdrawal: 'widerruf',
  cancellation: 'kuendigung',
};
