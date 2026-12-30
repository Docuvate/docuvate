// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Sign-in, invitation, password reset. */
import { useEffect, useState } from 'react';

import { Btn } from '../components/kit.js';
import {
  authClient,
  getSession,
  signIn,
  signInWithPasskey,
  verifySecondFactor,
} from '../api/session.js';
import { BASE, html } from '../lib/html.js';
import { nav, queryParam } from '../lib/router.js';
import { useTheme } from '../lib/theme.js';

/** What Docuvate does, as a picture: a document whose values are being found. Invented data. */
const READ = [
  ['w-half', 'Stadtwerke Musterstadt', 'Lieferant'],
  ['w-date', '8. Januar 2027', 'Fällig am'],
  ['w-sum', '84,20 €', 'Gesamtbetrag'],
];
function Picture() {
  return html`<div class="si-pic" aria-hidden="true">
    <div class="si-sheet">
      <i class="t"></i>
      ${READ.map(
        ([size, value, label], i) =>
          html`<div class="si-row" key=${label}>
            <i></i><i class="s"></i>
            <span class=${'si-hit ' + size} style=${{ '--i': i }}
              ><b>${value}</b><em>${label}</em></span
            >
          </div>`
      )}
      <i></i><i class="m"></i><i class="s"></i>
    </div>
    <img src=${BASE + 'mascot/mascot-base/mascot-base-960.webp'} alt="" />
  </div>`;
}

function AuthCard({ title, lead, children, onSubmit }) {
  useTheme();
  return html`<main class="signin ui">
    <section class="si-form">
      <div class="si-brand"><img src=${BASE + 'favicon.svg'} alt="" />Docuvate</div>
      <form onSubmit=${onSubmit} aria-label=${title}>
        <h1>${title}</h1>
        ${lead ? html`<p class="soft">${lead}</p>` : null}${children}
      </form>
    </section>
    <${Picture} />
  </main>`;
}

/** `passkeys`: off where the app runs at another address than the one passkeys belong to. */
export function SignIn({ onSignedIn, lead = 'Melden Sie sich bei Docuvate an.', passkeys = true }) {
  const [mode, setMode] = useState('password'); // password | code | forgot | sent
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [backup, setBackup] = useState(false);
  const [trust, setTrust] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const finish = async () => {
    const session = await getSession();
    if (session) onSignedIn(session);
    else setError('Anmeldung ist gerade nicht möglich. Bitte später erneut versuchen.');
  };
  const run = (fn) => async (e) => {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  const submitPassword = run(async () => {
    const r = await signIn(email.trim(), password);
    if (r === 'two-factor') {
      setMode('code');
      return;
    }
    if (r) {
      setError(r);
      return;
    }
    await finish();
  });
  const submitCode = run(async () => {
    const r = await verifySecondFactor(code.trim(), { backup, trustDevice: trust });
    if (r) {
      setError(r);
      return;
    }
    await finish();
  });
  const passkey = run(async () => {
    const r = await signInWithPasskey();
    if (r) {
      setError(r);
      return;
    }
    await finish();
  });
  const forgot = run(async () => {
    await authClient.requestPasswordReset({
      email: email.trim(),
      redirectTo: location.origin + BASE + 'reset-password',
    });
    setMode('sent');
  });
  const err = error && html`<p class="err" role="alert">${error}</p>`;
  if (mode === 'code')
    return html`<${AuthCard} title="Bestätigungscode" lead=${backup ? 'Geben Sie einen Ihrer Wiederherstellungscodes ein.' : 'Geben Sie den Code aus Ihrer Authenticator-App ein.'} onSubmit=${submitCode}>
      <div class="si-f"><label for="signin-code">${backup ? 'Wiederherstellungscode' : 'Code'}</label><input id="signin-code" class="input" autocomplete="one-time-code" inputmode=${backup ? 'text' : 'numeric'} autoFocus required value=${code} onInput=${(e) => setCode(e.target.value)} /></div>
      <label class="si-c"><input type="checkbox" checked=${trust} onChange=${(e) => setTrust(e.target.checked)} />Diesem Gerät 30 Tage vertrauen</label>
      ${err}<${Btn} kind="primary" type="submit" disabled=${busy}>${busy ? 'Wird geprüft …' : 'Bestätigen'}</${Btn}>
      <${Btn} kind="ghost" onClick=${() => {
        setBackup(!backup);
        setCode('');
        setError(null);
      }}>${backup ? 'Code aus der App verwenden' : 'Wiederherstellungscode verwenden'}</${Btn}>
    </${AuthCard}>`;
  if (mode === 'forgot' || mode === 'sent')
    return html`<${AuthCard} title="Passwort zurücksetzen" onSubmit=${forgot}>
      ${
        mode === 'sent'
          ? html`<p>
              Wenn ein Konto zu dieser Adresse existiert, ist eine E-Mail mit einem Link unterwegs.
              Der Link gilt eine Stunde.
            </p>`
          : html`<div class="si-f"><label for="forgot-email">E-Mail</label><input id="forgot-email" class="input" type="email" autocomplete="username" required value=${email} onInput=${(e) => setEmail(e.target.value)} /></div>${err}
        <${Btn} kind="primary" type="submit" disabled=${busy}>${busy ? 'Wird gesendet …' : 'Link senden'}</${Btn}>`
      }
      <${Btn} kind="ghost" onClick=${() => {
        setMode('password');
        setError(null);
      }}>Zur Anmeldung</${Btn}>
    </${AuthCard}>`;
  return html`<${AuthCard} title="Willkommen zurück" lead=${lead} onSubmit=${submitPassword}>
      <div class="si-f"><label for="signin-email">E-Mail</label><input id="signin-email" class="input" type="email" autocomplete="username webauthn" required value=${email} onInput=${(e) => setEmail(e.target.value)} /></div>
      <div class="si-f"><label for="signin-password">Passwort</label><input id="signin-password" class="input" type="password" autocomplete="current-password" required value=${password} onInput=${(e) => setPassword(e.target.value)} />
        <button type="button" class="lnk" onClick=${() => {
          setMode('forgot');
          setError(null);
        }}>Passwort vergessen?</button></div>
      ${err}
      <${Btn} kind="primary" type="submit" disabled=${busy}>${busy ? 'Wird angemeldet …' : 'Anmelden'}</${Btn}>
      ${
        passkeys
          ? html`<div class="si-or">oder</div>
              <${Btn} icon="fingerprint" disabled=${busy} onClick=${passkey}>Mit Passkey anmelden</${Btn}>`
          : null
      }
    </${AuthCard}>`;
}

/* Invitation link (/invite?token=…): the invited person sets a password for the new account. */
export function Invite() {
  const token = queryParam('token');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [state, setState] = useState(token ? 'form' : 'invalid');
  const [error, setError] = useState(null);
  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (password !== repeat) {
      setError('Die Passwörter stimmen nicht überein.');
      return;
    }
    const res = await fetch('/api/v1/invitations/accept', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token, password }),
    });
    if (res.ok) {
      setState('done');
      return;
    }
    const body = await res.json().catch(() => ({}));
    const key = body.message || body.error || '';
    setError(
      String(key).includes('invitationInvalid')
        ? 'Die Einladung ist abgelaufen oder wurde schon verwendet.'
        : String(key).toLowerCase().includes('password')
          ? 'Das Passwort erfüllt die Richtlinie nicht.'
          : 'Das Konto konnte nicht eingerichtet werden.'
    );
  }
  return html`<${AuthCard} title="Willkommen bei Docuvate" lead=${state === 'form' ? 'Legen Sie ein Passwort für Ihr Konto fest.' : null} onSubmit=${submit}>
    ${
      state === 'invalid'
        ? html`<p>Dieser Einladungslink ist unvollständig.</p>`
        : state === 'done'
          ? html`<p>Ihr Konto ist eingerichtet. Melden Sie sich jetzt an.</p>`
          : html`<div class="si-f"><label for="inv-1">Passwort</label><input id="inv-1" class="input" type="password" autocomplete="new-password" required value=${password} onInput=${(e) => setPassword(e.target.value)} /></div>
      <div class="si-f"><label for="inv-2">Wiederholen</label><input id="inv-2" class="input" type="password" autocomplete="new-password" required value=${repeat} onInput=${(e) => setRepeat(e.target.value)} /></div>
      ${error && html`<p class="err" role="alert">${error}</p>`}
      <${Btn} kind="primary" type="submit">Konto einrichten</${Btn}>`
    }
    <a class="btn ghost" href=${BASE} onClick=${() => nav('', { replace: true })}>Zur Anmeldung</a>
  </${AuthCard}>`;
}

/* Reached from the e-mail link (#reset-password?token=…); works without a session. */
export function ResetPassword() {
  const token = queryParam('token');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [state, setState] = useState(token ? 'form' : 'invalid');
  const [error, setError] = useState(null);
  const [minLength, setMinLength] = useState(12);
  useEffect(() => {
    fetch('/api/v1/auth/password-policy')
      .then((r) => r.json())
      .then((p) => p.minLength && setMinLength(p.minLength))
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (!token) return;
    fetch('/api/v1/auth/password-reset/verify?' + new URLSearchParams({ token }))
      .then((r) => r.json())
      .then((v) => !v.valid && setState('invalid'))
      .catch(() => {});
  }, []);
  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (password !== repeat) {
      setError('Die Passwörter stimmen nicht überein.');
      return;
    }
    const { error: err } = await authClient.resetPassword({ newPassword: password, token });
    if (err) {
      setError(
        err.code === 'INVALID_TOKEN'
          ? 'Der Link ist abgelaufen. Fordern Sie einen neuen an.'
          : err.message || 'Das Passwort erfüllt die Richtlinie nicht.'
      );
      return;
    }
    setState('done');
  }
  return html`<${AuthCard} title="Neues Passwort" onSubmit=${submit}>
    ${
      state === 'invalid'
        ? html`<p>Dieser Link ist ungültig oder abgelaufen.</p>`
        : state === 'done'
          ? html`<p>Ihr Passwort ist geändert. Sie können sich jetzt anmelden.</p>`
          : html`<div class="si-f"><label for="rp-1">Neues Passwort</label><input id="rp-1" class="input" type="password" autocomplete="new-password" minLength=${minLength} required value=${password} onInput=${(e) => setPassword(e.target.value)} /></div>
      <div class="si-f"><label for="rp-2">Wiederholen</label><input id="rp-2" class="input" type="password" autocomplete="new-password" required value=${repeat} onInput=${(e) => setRepeat(e.target.value)} /></div>
      <p class="soft">Mindestens ${minLength} Zeichen.</p>
      ${error && html`<p class="err" role="alert">${error}</p>`}
      <${Btn} kind="primary" type="submit">Passwort speichern</${Btn}>`
    }
    <a class="btn ghost" href=${BASE} onClick=${() => nav('', { replace: true })}>Zur Anmeldung</a>
  </${AuthCard}>`;
}
