// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Sign-in, invitation, password reset. */
import { useEffect, useState } from 'react';

import { Btn } from '../components/kit.js';
import { extensionStep } from '../extensions.js';
import {
  authClient,
  getSession,
  getSignUpStatus,
  signIn,
  signInWithPasskey,
  signInWithRecoveryCode,
  signUp,
  verifyOldBackupCode,
  verifySecondFactor,
} from '../api/session.js';
import { BASE, html } from '../lib/html.js';
import { nav, queryParam } from '../lib/router.js';
import { passwordRules, signUpErrorText, startMode } from '../lib/signUp.js';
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

/** `plain`: the content brings its own form. */
export function AuthCard({ title, lead, children, onSubmit, plain }) {
  useTheme();
  return html`<main class="signin ui">
    <section class="si-form">
      <div class="si-brand"><img src=${BASE + 'favicon.svg'} alt="" />Docuvate</div>
      ${
        plain
          ? html`<div class="si-w"><h1>${title}</h1>${children}</div>`
          : html`<form onSubmit=${onSubmit} aria-label=${title}>
              <h1>${title}</h1>
              ${lead ? html`<p class="soft">${lead}</p>` : null}${children}
            </form>`
      }
    </section>
    <${Picture} />
  </main>`;
}

/**
 * The password rules of this installation. `policy` is null until they are loaded; without them
 * no password can be set, so `failed` tells the form to say so.
 */
function usePasswordPolicy() {
  const [state, setState] = useState({ policy: null, failed: false });
  useEffect(() => {
    fetch('/api/v1/auth/password-policy')
      .then(async (r) => {
        const policy = r.ok ? await r.json() : null;
        setState(policy?.minLength ? { policy, failed: false } : { policy: null, failed: true });
      })
      .catch(() => setState({ policy: null, failed: true }));
  }, []);
  return state;
}

const policyMissing = html`<p class="err" role="alert">Die Passwortregeln konnten nicht geladen werden. Bitte laden Sie die Seite neu.</p>`;

/** Agreement to the terms and privacy policy of this installation, where it has any. */
function Consent({ status, checked, onChange }) {
  const links = [
    [status?.termsUrl, 'den AGB'],
    [status?.privacyUrl, 'der Datenschutzerklärung'],
  ].filter(([url]) => url);
  if (!links.length) return null;
  return html`<label class="si-c"><input type="checkbox" required checked=${checked} onChange=${(e) => onChange(e.target.checked)} />
    <span>Ich stimme ${links.map(
      ([url, text], i) => html`<span key=${url}>${i ? ' und ' : ''}<a href=${url} target="_blank" rel="noopener">${text}</a></span>`
    )} zu.</span></label>`;
}

/** Creates an account: the first one of a new installation, or any while registration is open. */
function SignUp({ status, onCreated, onSignIn }) {
  const first = status.firstAccount;
  const { policy, failed: policyFailed } = usePasswordPolicy();
  const [accepted, setAccepted] = useState(false);
  const [sent, setSent] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    extensionStep('signup_view');
  }, []);
  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (password !== repeat) {
      setError('Die Passwörter stimmen nicht überein.');
      return;
    }
    setBusy(true);
    try {
      const failed = await signUp({
        name: name.trim(),
        email: email.trim(),
        password,
        acceptTerms: accepted,
        callbackURL: location.origin + BASE,
      });
      if (failed) {
        setError(signUpErrorText(failed, await getSignUpStatus()));
        return;
      }
      extensionStep('signup_done');
      if (status.emailVerification) setSent(true);
      else await onCreated();
    } catch {
      setError(signUpErrorText({}, null));
    } finally {
      setBusy(false);
    }
  }
  if (sent)
    return html`<${AuthCard} title="Bitte E-Mail bestätigen">
      <p>Wir haben einen Link an ${email.trim()} geschickt. Mit einem Klick darauf ist Ihr Konto fertig. Der Link gilt eine Stunde.</p>
      <${Btn} kind="ghost" onClick=${onSignIn}>Zur Anmeldung</${Btn}>
    </${AuthCard}>`;
  return html`<${AuthCard} title=${first ? 'Willkommen bei Docuvate' : 'Konto anlegen'} lead=${first ? 'Legen Sie das erste Konto an. Damit verwalten Sie Docuvate und laden weitere Personen ein.' : null} onSubmit=${submit}>
      <div class="si-f"><label for="su-name">Name</label><input id="su-name" class="input" autocomplete="name" required value=${name} onInput=${(e) => setName(e.target.value)} /></div>
      <div class="si-f"><label for="su-email">E-Mail</label><input id="su-email" class="input" type="email" autocomplete="username" required value=${email} onInput=${(e) => setEmail(e.target.value)} /></div>
      <div class="si-f"><label for="su-1">Passwort</label><input id="su-1" class="input" type="password" autocomplete="new-password" minLength=${policy?.minLength} aria-describedby="su-rules" required value=${password} onInput=${(e) => setPassword(e.target.value)} />
        <span id="su-rules" class="soft">${policy ? passwordRules(policy) : null}</span></div>
      <div class="si-f"><label for="su-2">Passwort wiederholen</label><input id="su-2" class="input" type="password" autocomplete="new-password" required value=${repeat} onInput=${(e) => setRepeat(e.target.value)} /></div>
      <${Consent} status=${status} checked=${accepted} onChange=${setAccepted} />
      ${policyFailed ? policyMissing : null}
      ${error && html`<p class="err" role="alert">${error}</p>`}
      <${Btn} kind="primary" type="submit" disabled=${busy || !policy}>${busy ? 'Wird angelegt …' : 'Konto anlegen'}</${Btn}>
      <${Btn} kind="ghost" onClick=${onSignIn}>Zur Anmeldung</${Btn}>
    </${AuthCard}>`;
}

/**
 * `passkeys`: off where the app runs at another address than the one passkeys belong to.
 * `registration`: whether accounts can be created here; the administration only signs in.
 */
export function SignIn({ onSignedIn, lead = 'Melden Sie sich bei Docuvate an.', passkeys = true, registration = false, register = false }) {
  // null (loading) | password | code | passkey | recovery | forgot | sent | register
  const [mode, setMode] = useState(registration ? null : 'password');
  const [signUpStatus, setSignUpStatus] = useState(null);
  useEffect(() => {
    if (!registration) return;
    getSignUpStatus().then((status) => {
      setSignUpStatus(status);
      setMode(register && status?.selfRegistration ? 'register' : startMode(status));
    });
  }, []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [codePending, setCodePending] = useState(false);
  const [newPassword, setNewPassword] = useState('');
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
      setCodePending(true);
      setMode('code');
      return;
    }
    if (r === 'passkey') {
      setMode('passkey');
      return;
    }
    if (r) {
      setError(r);
      return;
    }
    await finish();
  });
  const submitCode = run(async () => {
    const r = await verifySecondFactor(code.trim(), { trustDevice: trust });
    if (r) {
      setError(r);
      return;
    }
    await finish();
  });
  const submitRecovery = run(async () => {
    const r = await signInWithRecoveryCode({ email: email.trim(), code: code.trim(), newPassword });
    if (r && !(codePending && !newPassword && (await verifyOldBackupCode(code.trim())))) {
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
  const go = (next) => () => {
    setMode(next);
    setCode('');
    setError(null);
  };
  const recovery = html`<${Btn} kind="ghost" onClick=${go('recovery')}>Wiederherstellungscode verwenden</${Btn}>`;
  const back = html`<${Btn} kind="ghost" onClick=${go('password')}>Zur Anmeldung</${Btn}>`;
  if (mode === null) return html`<div class="boot">Docuvate wird geladen …</div>`;
  if (mode === 'register')
    return html`<${SignUp} status=${signUpStatus} onCreated=${finish} onSignIn=${() => {
      setMode('password');
      setError(null);
    }} />`;
  if (mode === 'code')
    return html`<${AuthCard} title="Bestätigungscode" lead="Geben Sie den Code aus Ihrer Authenticator-App ein." onSubmit=${submitCode}>
      <div class="si-f"><label for="signin-code">Code</label><input id="signin-code" class="input" autocomplete="one-time-code" inputmode="numeric" autoFocus required value=${code} onInput=${(e) => setCode(e.target.value)} /></div>
      <label class="si-c"><input type="checkbox" checked=${trust} onChange=${(e) => setTrust(e.target.checked)} />Diesem Gerät 30 Tage vertrauen</label>
      ${err}<${Btn} kind="primary" type="submit" disabled=${busy}>${busy ? 'Wird geprüft …' : 'Bestätigen'}</${Btn}>
      ${recovery}
    </${AuthCard}>`;
  if (mode === 'passkey')
    return html`<${AuthCard} title="Mit Passkey bestätigen" lead=${passkeys ? 'Für Ihr Konto ist ein Passkey eingerichtet. Das Passwort allein reicht nicht.' : 'Das Passwort allein reicht nicht, und Passkeys gelten nur in Docuvate selbst. Richten Sie dort unter „Konto und Sicherheit“ die Zwei-Faktor-Anmeldung ein.'} onSubmit=${passkey}>
      ${err}${passkeys ? html`<${Btn} kind="primary" type="submit" icon="fingerprint" disabled=${busy}>Mit Passkey bestätigen</${Btn}>` : null}
      ${recovery}${back}
    </${AuthCard}>`;
  if (mode === 'recovery')
    return html`<${AuthCard} title="Wiederherstellungscode" lead="Ein Code meldet Sie einmal an, wenn Passwort, Telefon oder Passkey fehlt." onSubmit=${submitRecovery}>
      <div class="si-f"><label for="rec-email">E-Mail</label><input id="rec-email" class="input" type="email" autocomplete="username" required value=${email} onInput=${(e) => setEmail(e.target.value)} /></div>
      <div class="si-f"><label for="rec-code">Wiederherstellungscode</label><input id="rec-code" class="input num" autocomplete="off" autoFocus required value=${code} onInput=${(e) => setCode(e.target.value)} /></div>
      <div class="si-f"><label for="rec-new">Neues Passwort</label><input id="rec-new" class="input" type="password" autocomplete="new-password" aria-describedby="rec-hint" value=${newPassword} onInput=${(e) => setNewPassword(e.target.value)} />
        <span id="rec-hint" class="soft">Nur wenn Sie das alte nicht mehr wissen.</span></div>
      ${err}<${Btn} kind="primary" type="submit" disabled=${busy}>${busy ? 'Wird geprüft …' : 'Anmelden'}</${Btn}>
      ${back}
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
      ${
        passkeys
          ? html`<${Btn} kind="primary" icon="fingerprint" disabled=${busy} onClick=${passkey}>Mit Passkey anmelden</${Btn}>
              <div class="si-or">oder mit Passwort und Code</div>`
          : null
      }
      <div class="si-f"><label for="signin-email">E-Mail</label><input id="signin-email" class="input" type="email" autocomplete="username webauthn" required value=${email} onInput=${(e) => setEmail(e.target.value)} /></div>
      <div class="si-f"><label for="signin-password">Passwort</label><input id="signin-password" class="input" type="password" autocomplete="current-password" required value=${password} onInput=${(e) => setPassword(e.target.value)} />
        <button type="button" class="lnk" onClick=${go('forgot')}>Passwort vergessen?</button></div>
      ${err}
      <${Btn} kind=${passkeys ? undefined : 'primary'} type="submit" disabled=${busy}>${busy ? 'Wird angemeldet …' : 'Weiter'}</${Btn}>
      ${recovery}
      ${
        signUpStatus?.selfRegistration &&
        html`<${Btn} kind="ghost" onClick=${go('register')}>Konto anlegen</${Btn}>`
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
  const [accepted, setAccepted] = useState(false);
  const [status, setStatus] = useState(null);
  useEffect(() => {
    getSignUpStatus().then(setStatus);
  }, []);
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
      body: JSON.stringify({ token, password, acceptTerms: accepted }),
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
        : String(key).includes('termsNotAccepted')
          ? 'Bitte stimmen Sie den Bedingungen zu.'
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
      <${Consent} status=${status} checked=${accepted} onChange=${setAccepted} />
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
  const { policy, failed: policyFailed } = usePasswordPolicy();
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
          : html`<div class="si-f"><label for="rp-1">Neues Passwort</label><input id="rp-1" class="input" type="password" autocomplete="new-password" minLength=${policy?.minLength} required value=${password} onInput=${(e) => setPassword(e.target.value)} /></div>
      <div class="si-f"><label for="rp-2">Wiederholen</label><input id="rp-2" class="input" type="password" autocomplete="new-password" required value=${repeat} onInput=${(e) => setRepeat(e.target.value)} /></div>
      ${policy ? html`<p class="soft">${passwordRules(policy)}</p>` : null}
      ${policyFailed ? policyMissing : null}
      ${error && html`<p class="err" role="alert">${error}</p>`}
      <${Btn} kind="primary" type="submit" disabled=${!policy}>Passwort speichern</${Btn}>`
    }
    <a class="btn ghost" href=${BASE} onClick=${() => nav('', { replace: true })}>Zur Anmeldung</a>
  </${AuthCard}>`;
}
