// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Forms around the ways to sign in, for the settings and for the page that sets one up. */
import { useEffect, useState } from 'react';

import { html } from '../lib/html.js';
import { Btn, Field } from './kit.js';

/** Runs `go` with the form's own state: busy while it works, its error as text below the fields. */
export function useSubmit(go) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await go(e);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, submit };
}

const Problem = ({ children }) =>
  children ? html`<p class="err" role="alert">${children}</p>` : null;

/**
 * The password before something changes at the account. `go` gets { password }, or { email } from
 * people without a password (`byEmail`), and may throw an Error to show.
 */
export function OwnerForm({ text, cta, danger, byEmail, go, cancel }) {
  const [value, setValue] = useState('');
  const { busy, error, submit } = useSubmit(() =>
    go(byEmail ? { email: value.trim() } : { password: value })
  );
  return html`<form class="panel sub" onSubmit=${submit}>
    <span>${text}</span>
    <${Field} label=${byEmail ? 'Ihre E-Mail-Adresse' : 'Passwort'}><input class="input" type=${byEmail ? 'email' : 'password'} autocomplete=${byEmail ? 'email' : 'current-password'} required autoFocus value=${value} onInput=${(e) => setValue(e.target.value)} /></${Field}>
    <${Problem}>${error}</${Problem}>
    <div class="chips"><${Btn} kind=${'sm ' + (danger ? 'danger solid' : 'primary')} type="submit" disabled=${busy}>${cta}</${Btn}><${Btn} kind="sm" onClick=${cancel}>Abbrechen</${Btn}></div>
  </form>`;
}

/** Connects an authenticator app. `go` gets the code and may throw. */
export function AppForm({ uri, go, cancel, cancelLabel = 'Abbrechen' }) {
  const [qr, setQr] = useState('');
  const [code, setCode] = useState('');
  useEffect(() => {
    import('qrcode')
      .then(({ default: QRCode }) => QRCode.toDataURL(uri, { margin: 1, width: 180 }))
      .then(setQr);
  }, [uri]);
  const secret = new URL(uri).searchParams.get('secret');
  const { busy, error, submit } = useSubmit(() => go(code.trim()));
  return html`<form class="panel sub" onSubmit=${submit}>
    <span>QR-Code mit einer Authenticator-App scannen, dann den angezeigten Code eingeben.</span>
    <img class="qr" src=${qr || undefined} alt="QR-Code für die Authenticator-App" width="180" height="180" />
    <span class="muted">Ohne Kamera diesen Schlüssel eingeben: <span class="num key">${secret}</span></span>
    <${Field} label="Code aus der App"><input class="input num" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" title="6 Ziffern" required autoFocus value=${code} onInput=${(e) => setCode(e.target.value)} /></${Field}>
    <${Problem}>${error}</${Problem}>
    <div class="chips"><${Btn} kind="sm primary" type="submit" disabled=${busy}>Weiter</${Btn}><${Btn} kind="sm" onClick=${cancel}>${cancelLabel}</${Btn}></div>
  </form>`;
}

function saveCodes(codes) {
  const text = `Docuvate: Wiederherstellungscodes vom ${new Date().toLocaleDateString('de-DE')}\nJeder Code meldet Sie einmal an.\n\n${codes.join('\n')}\n`;
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const link = Object.assign(document.createElement('a'), {
    href: url,
    download: 'docuvate-wiederherstellungscodes.txt',
  });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The codes, shown once: the last button waits until the person says they are kept. */
export function RecoveryCodes({ codes, done, cta }) {
  const [kept, setKept] = useState(false);
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(codes.join('\n')).then(() => setCopied(true), () => {});
  return html`<form class="panel sub" aria-label="Ihre Wiederherstellungscodes" onSubmit=${(e) => {
    e.preventDefault();
    done();
  }}>
    <b>Ihre Wiederherstellungscodes</b>
    <span class="muted">Jeder Code meldet Sie einmal an, wenn Passwort, Telefon oder Passkey fehlt. Sie sehen die Codes nur jetzt; frühere gelten nicht mehr.</span>
    <div class="crop num codes">${codes.map((c) => html`<span key=${c}>${c}</span>`)}</div>
    <div class="chips"><${Btn} kind="sm" icon="download" onClick=${() => saveCodes(codes)}>Herunterladen</${Btn}><${Btn} kind="sm" icon=${copied ? 'check' : 'copy'} onClick=${copy}>${copied ? 'Kopiert' : 'Kopieren'}</${Btn}></div>
    <label class="keep"><input type="checkbox" checked=${kept} onChange=${(e) => setKept(e.target.checked)} />Ich habe die Codes gesichert.</label>
    <${Btn} kind="primary" type="submit" disabled=${!kept}>${cta}</${Btn}>
  </form>`;
}
