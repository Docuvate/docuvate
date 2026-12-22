// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Sign-in, invitation, password reset. */
import { useEffect, useState } from 'react';

import {
  authClient,
  getSession,
  signIn,
  signInWithPasskey,
  verifySecondFactor,
} from '../api/session.js';
import { BASE, Icon, html } from '../lib/html.js';
import { nav, queryParam } from '../lib/router.js';

/* ---------- concept & migration ---------- */

/* ---------- app root ---------- */
/* ---------- session ---------- */
function AuthCard({ title, children, onSubmit }) {
  return html`<main class="signin">
    <form class="signin-card" onSubmit=${onSubmit} aria-label=${title}>
      <div class="signin-brand"><img src=${BASE + 'favicon.svg'} alt="" class="logo logo-img" /><b>Docuvate</b></div>
      <img class="signin-mascot" src=${BASE + 'mascot/mascot-base/mascot-base-480.webp'} alt="" />
      <h1>${title}</h1>${children}
    </form></main>`;
}

export function SignIn({ onSignedIn }) {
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
  const err = error && html`<p class="signin-error" role="alert">${error}</p>`;
  if (mode === 'code')
    return html`<${AuthCard} title="Bestätigungscode" onSubmit=${submitCode}>
      <p class="muted" style=${{ marginTop: 0 }}>${backup ? 'Geben Sie einen Ihrer Wiederherstellungscodes ein.' : 'Geben Sie den Code aus Ihrer Authenticator-App ein.'}</p>
      <div class="form-row"><label for="signin-code">${backup ? 'Wiederherstellungscode' : 'Code'}</label><input id="signin-code" class="input" autocomplete="one-time-code" inputmode=${backup ? 'text' : 'numeric'} autoFocus required value=${code} onInput=${(e) => setCode(e.target.value)} /></div>
      <label style=${{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked=${trust} onChange=${(e) => setTrust(e.target.checked)} />Diesem Gerät 30 Tage vertrauen</label>
      ${err}<button class="btn primary" type="submit" disabled=${busy} style=${{ justifyContent: 'center' }}>${busy ? 'Wird geprüft …' : 'Bestätigen'}</button>
      <button type="button" class="btn ghost" onClick=${() => {
        setBackup(!backup);
        setCode('');
        setError(null);
      }}>${backup ? 'Code aus der App verwenden' : 'Wiederherstellungscode verwenden'}</button>
    </${AuthCard}>`;
  if (mode === 'forgot' || mode === 'sent')
    return html`<${AuthCard} title="Passwort zurücksetzen" onSubmit=${forgot}>
      ${
        mode === 'sent'
          ? html`<p>Wenn ein Konto zu dieser Adresse existiert, ist eine E-Mail mit einem Link unterwegs. Der Link gilt eine Stunde.</p>`
          : html`<div class="form-row"><label for="forgot-email">E-Mail</label><input id="forgot-email" class="input" type="email" autocomplete="username" required value=${email} onInput=${(e) => setEmail(e.target.value)} /></div>${err}
        <button class="btn primary" type="submit" disabled=${busy} style=${{ justifyContent: 'center' }}>${busy ? 'Wird gesendet …' : 'Link senden'}</button>`
      }
      <button type="button" class="btn ghost" onClick=${() => {
        setMode('password');
        setError(null);
      }}>Zur Anmeldung</button>
    </${AuthCard}>`;
  return html`<${AuthCard} title="Anmelden" onSubmit=${submitPassword}>
      <div class="form-row"><label for="signin-email">E-Mail</label><input id="signin-email" class="input" type="email" autocomplete="username webauthn" required value=${email} onInput=${(e) => setEmail(e.target.value)} /></div>
      <div class="form-row"><label for="signin-password">Passwort</label><input id="signin-password" class="input" type="password" autocomplete="current-password" required value=${password} onInput=${(e) => setPassword(e.target.value)} /></div>
      ${err}
      <button class="btn primary" type="submit" disabled=${busy} style=${{ justifyContent: 'center' }}>${busy ? 'Wird angemeldet …' : 'Anmelden'}</button>
      <button type="button" class="btn" disabled=${busy} onClick=${passkey} style=${{ justifyContent: 'center' }}><${Icon} n="fingerprint" s=${15} />Mit Passkey anmelden</button>
      <button type="button" class="btn ghost" onClick=${() => {
        setMode('forgot');
        setError(null);
      }}>Passwort vergessen?</button>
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
  return html`<${AuthCard} title="Willkommen bei Docuvate" onSubmit=${submit}>
    ${
      state === 'invalid'
        ? html`<p>Dieser Einladungslink ist unvollständig.</p>`
        : state === 'done'
          ? html`<p>Ihr Konto ist eingerichtet. Melden Sie sich jetzt an.</p>`
          : html`<p class="muted" style=${{ marginTop: 0 }}>Legen Sie ein Passwort für Ihr Konto fest.</p>
      <div class="form-row"><label for="inv-1">Passwort</label><input id="inv-1" class="input" type="password" autocomplete="new-password" required value=${password} onInput=${(e) => setPassword(e.target.value)} /></div>
      <div class="form-row"><label for="inv-2">Wiederholen</label><input id="inv-2" class="input" type="password" autocomplete="new-password" required value=${repeat} onInput=${(e) => setRepeat(e.target.value)} /></div>
      ${error && html`<p class="signin-error" role="alert">${error}</p>`}
      <button class="btn primary" type="submit" style=${{ justifyContent: 'center' }}>Konto einrichten</button>`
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
          : html`<div class="form-row"><label for="rp-1">Neues Passwort</label><input id="rp-1" class="input" type="password" autocomplete="new-password" minLength=${minLength} required value=${password} onInput=${(e) => setPassword(e.target.value)} /></div>
      <div class="form-row"><label for="rp-2">Wiederholen</label><input id="rp-2" class="input" type="password" autocomplete="new-password" required value=${repeat} onInput=${(e) => setRepeat(e.target.value)} /></div>
      <p class="muted" style=${{ fontSize: 12, margin: 0 }}>Mindestens ${minLength} Zeichen.</p>
      ${error && html`<p class="signin-error" role="alert">${error}</p>`}
      <button class="btn primary" type="submit" style=${{ justifyContent: 'center' }}>Passwort speichern</button>`
    }
    <a class="btn ghost" href=${BASE} onClick=${() => nav('', { replace: true })}>Zur Anmeldung</a>
  </${AuthCard}>`;
}
