// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* A password alone does not open an account: whoever has neither a passkey nor a second factor sets
 * one up here before going on. The API refuses such an account as well. */
import { useEffect, useState } from 'react';

import {
  addPasskey,
  authClient,
  newRecoveryCodes,
  ownerError,
  signInProtection,
  signOut,
  takeTypedPassword,
} from '../api/session.js';
import { Btn } from '../components/kit.js';
import { AppForm, RecoveryCodes, useSubmit } from '../components/signInMethods.js';
import { html } from '../lib/html.js';
import { browserName } from '../lib/userAgent.js';
import { AuthCard } from './auth.js';

/** `passkeys`: off where the app runs at another address than the one passkeys belong to. */
export function SecureSignIn({ passkeys = true, onSignedOut, children }) {
  const [state, setState] = useState('loading'); // loading | failed | choose | app | codes | ready
  const [uri, setUri] = useState('');
  const [codes, setCodes] = useState([]);
  const [kept] = useState(takeTypedPassword);
  const [typed, setTyped] = useState('');
  const password = kept || typed;
  const load = () => {
    setState('loading');
    signInProtection()
      .then((p) => setState(p.setupRequired ? 'choose' : 'ready'))
      .catch(() => setState('failed'));
  };
  useEffect(load, []);
  const showCodes = async () => {
    try {
      setCodes(await newRecoveryCodes({ password }));
      setState('codes');
    } catch {
      // The account is safe already; the settings offer the codes as well.
      setState('ready');
    }
  };
  const { busy, error, submit } = useSubmit(async (e) => {
    if (e.nativeEvent.submitter?.value === 'passkey') {
      await addPasskey({ password }, browserName(navigator.userAgent));
      await showCodes();
      return;
    }
    const { data, error: refused } = await authClient.twoFactor.enable({ password });
    if (refused) throw new Error(ownerError(refused));
    setUri(data.totpURI);
    setState('app');
  });
  if (state === 'ready') return children;
  if (state === 'loading') return html`<div class="boot">Docuvate wird geladen …</div>`;
  if (state === 'failed')
    return html`<div class="boot">Docuvate ist gerade nicht erreichbar. <${Btn} kind="sm" onClick=${load}>Erneut versuchen</${Btn}></div>`;
  if (state === 'app')
    return html`<${AuthCard} title="App verbinden" plain>
      <${AppForm} uri=${uri} cancelLabel="Zurück" cancel=${() => setState('choose')} go=${async (code) => {
        const { error: wrong } = await authClient.twoFactor.verifyTotp({ code });
        if (wrong) throw new Error('Der Code stimmt nicht.');
        await showCodes();
      }} />
    </${AuthCard}>`;
  if (state === 'codes')
    return html`<${AuthCard} title="Fast fertig" plain><${RecoveryCodes} codes=${codes} cta="Abschließen" done=${() => setState('ready')} /></${AuthCard}>`;
  return html`<${AuthCard} title="Anmeldung absichern" lead=${passkeys ? 'Ein Passwort allein reicht nicht. Wählen Sie, wie Sie sich künftig anmelden.' : 'Ein Passwort allein reicht nicht. Verbinden Sie eine Authenticator-App.'} onSubmit=${submit}>
    ${kept ? null : html`<div class="si-f"><label for="sec-password">Passwort</label><input id="sec-password" class="input" type="password" autocomplete="current-password" required value=${typed} onInput=${(e) => setTyped(e.target.value)} /></div>`}
    ${error && html`<p class="err" role="alert">${error}</p>`}
    ${
      passkeys
        ? html`<${Btn} kind="primary" type="submit" value="passkey" icon="fingerprint" disabled=${busy}>Passkey anlegen</${Btn}>
          <p class="soft">Empfohlen: Fingerabdruck, Gesicht oder Geräte-PIN, danach ohne Passwort.</p>`
        : null
    }
    <${Btn} kind=${passkeys ? undefined : 'primary'} type="submit" value="app" icon="smartphone" disabled=${busy}>Authenticator-App verbinden</${Btn}>
    <p class="soft">Passwort und dazu ein Code vom Telefon.</p>
    <${Btn} kind="ghost" onClick=${() => signOut().then(onSignedOut)}>Abmelden</${Btn}>
  </${AuthCard}>`;
}
