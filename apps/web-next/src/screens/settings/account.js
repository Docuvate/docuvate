// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Password, passkeys, two-factor. */
import { Fragment, useEffect, useState } from 'react';

import { authClient } from '../../api/session.js';
import { fmtDate } from '../../lib/format.js';
import { Icon, html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';

/* ---------- settings ---------- */
export function AccountSecurity() {
  const { S, A } = useApp();
  const [pw, setPw] = useState({ current: '', next: '' });
  const [keys, setKeys] = useState(null);
  const [tf, setTf] = useState({
    step: 'idle',
    password: '',
    uri: '',
    qr: '',
    backup: [],
    code: '',
  });
  const [twoFactorOn, setTwoFactorOn] = useState(!!S.user?.twoFactorEnabled);
  const loadKeys = () =>
    authClient.passkey
      .listUserPasskeys()
      .then(({ data }) => setKeys(data ?? []))
      .catch(() => setKeys([]));
  useEffect(() => {
    loadKeys();
  }, []);
  const changePassword = async (e) => {
    e.preventDefault();
    const { error } = await authClient.changePassword({
      currentPassword: pw.current,
      newPassword: pw.next,
      revokeOtherSessions: true,
    });
    if (error) {
      A.toast(
        error.status === 400 || error.status === 401
          ? 'Aktuelles Passwort stimmt nicht oder das neue erfüllt die Richtlinie nicht.'
          : 'Passwort nicht geändert.'
      );
      return;
    }
    setPw({ current: '', next: '' });
    A.toast('Passwort geändert. Andere Sitzungen sind abgemeldet.');
  };
  const addKey = async () => {
    const { error } = await authClient.passkey.addPasskey({
      name: navigator.platform || 'Passkey',
    });
    if (error) A.toast('Passkey nicht angelegt.');
    else {
      A.toast('Passkey angelegt.');
      loadKeys();
    }
  };
  const delKey = async (k) => {
    const { error } = await authClient.passkey.deletePasskey({ id: k.id });
    if (error) A.toast('Passkey nicht entfernt.');
    else loadKeys();
  };
  const startTf = async (e) => {
    e.preventDefault();
    const { data, error } = await authClient.twoFactor.enable({ password: tf.password });
    if (error || !data) {
      A.toast('Passwort stimmt nicht.');
      return;
    }
    const { default: QRCode } = await import('qrcode');
    setTf({
      ...tf,
      step: 'verify',
      uri: data.totpURI,
      qr: await QRCode.toDataURL(data.totpURI, { margin: 1, width: 180 }),
      backup: data.backupCodes ?? [],
      password: '',
    });
  };
  const verifyTf = async (e) => {
    e.preventDefault();
    const { error } = await authClient.twoFactor.verifyTotp({ code: tf.code.trim() });
    if (error) {
      A.toast('Der Code stimmt nicht.');
      return;
    }
    setTwoFactorOn(true);
    setTf({ ...tf, step: 'done', code: '' });
    A.toast('Zwei-Faktor-Anmeldung ist aktiv.');
  };
  /** New codes replace the old ones; better-auth asks for the password again. */
  const renewCodes = async () => {
    const { data, error } = await authClient.twoFactor.generateBackupCodes({
      password: tf.password,
    });
    if (error || !data) {
      A.toast('Passwort stimmt nicht.');
      return;
    }
    setTf({ ...tf, step: 'codes', password: '', backup: data.backupCodes ?? [] });
  };
  const disableTf = async (e) => {
    e.preventDefault();
    const { error } = await authClient.twoFactor.disable({ password: tf.password });
    if (error) {
      A.toast('Passwort stimmt nicht.');
      return;
    }
    setTwoFactorOn(false);
    setTf({ step: 'idle', password: '', uri: '', qr: '', backup: [], code: '' });
    A.toast('Zwei-Faktor-Anmeldung ist aus.');
  };
  return html`<${Fragment}>
    <div class="section-t">Passwort</div>
    <form class="srow" onSubmit=${changePassword}><div><div class="n">Passwort ändern</div><div class="d">Danach sind Ihre anderen Sitzungen abgemeldet.</div></div>
      <div style=${{ display: 'grid', gap: 'var(--dv-space-xs)', minWidth: 260 }}><input class="input" type="password" autocomplete="current-password" placeholder="Aktuelles Passwort" aria-label="Aktuelles Passwort" required value=${pw.current} onInput=${(e) => setPw({ ...pw, current: e.target.value })} /><input class="input" type="password" autocomplete="new-password" placeholder="Neues Passwort" aria-label="Neues Passwort" required value=${pw.next} onInput=${(e) => setPw({ ...pw, next: e.target.value })} /><button class="btn sm">Ändern</button></div></form>
    <div class="section-t">Passkeys</div>
    <div class="srow"><div><div class="n">Anmelden ohne Passwort</div><div class="d">${keys === null ? 'Wird geladen …' : keys.length ? keys.length + ' Passkey' + (keys.length === 1 ? '' : 's') : 'Noch kein Passkey.'}</div></div><button class="btn sm" onClick=${addKey}><${Icon} n="fingerprint" s=${14} />Passkey hinzufügen</button></div>
    ${(keys || []).map(
      (k) =>
        html`<div key=${k.id} class="srow">
          <div>
            <div class="n">${k.name || 'Passkey'}</div>
            <div class="d">angelegt ${fmtDate(String(k.createdAt).slice(0, 10))}</div>
          </div>
          <button
            class="btn sm danger"
            onClick=${() => A.ask(`Passkey „${k.name || 'Passkey'}“ entfernen?`, 'Mit diesem Gerät können Sie sich danach nur noch mit Passwort anmelden.', () => delKey(k), 'Entfernen')}
          >
            Entfernen
          </button>
        </div>`
    )}
    <div class="section-t">Zwei-Faktor-Anmeldung</div>
    ${
      tf.step === 'codes' || (tf.step === 'done' && tf.backup.length)
        ? html`<div class="srow" style=${{ alignItems: 'start' }}>
            <div>
              <div class="n">Ihre Wiederherstellungscodes</div>
              <div class="d">
                Jeder Code meldet Sie einmal an, wenn Sie Ihr Telefon nicht haben. Sie sehen die
                Codes nur jetzt; frühere gelten nicht mehr.
              </div>
              <div
                class="crop num"
                style=${{ marginTop: 'var(--dv-space-xs)', display: 'grid', gridTemplateColumns: 'repeat(2, auto)', gap: 'var(--dv-space-3xs) var(--dv-space-md)' }}
              >
                ${tf.backup.map((c) => html`<span key=${c}>${c}</span>`)}
              </div>
            </div>
            <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)' }}>
              <button class="btn sm" onClick=${() => A.copy(tf.backup.join('\n'), 'Codes')}>
                <${Icon} n="copy" s=${14} />Kopieren</button
              ><button
                class="btn sm primary"
                onClick=${() => setTf({ ...tf, step: 'idle', backup: [] })}
              >
                Ich habe sie gesichert
              </button>
            </div>
          </div>`
        : twoFactorOn && tf.step !== 'done'
          ? html`<form class="srow" onSubmit=${disableTf}>
              <div>
                <div class="n">Aktiv</div>
                <div class="d">
                  Bei der Anmeldung wird ein Code aus Ihrer App abgefragt. Für Änderungen Passwort
                  eingeben.
                </div>
              </div>
              <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)' }}>
                <input
                  class="input"
                  type="password"
                  autocomplete="current-password"
                  placeholder="Passwort"
                  aria-label="Passwort"
                  required
                  value=${tf.password}
                  onInput=${(e) => setTf({ ...tf, password: e.target.value })}
                /><button
                  type="button"
                  class="btn sm"
                  disabled=${!tf.password}
                  onClick=${renewCodes}
                >
                  Neue Wiederherstellungscodes</button
                ><button class="btn sm danger">Ausschalten</button>
              </div>
            </form>`
          : tf.step === 'verify'
            ? html`<form class="srow" onSubmit=${verifyTf} style=${{ alignItems: 'start' }}>
                <div>
                  <div class="n">App einrichten</div>
                  <div class="d">
                    QR-Code mit einer Authenticator-App scannen, dann den angezeigten Code eingeben.
                    Bewahren Sie die Wiederherstellungscodes sicher auf.
                  </div>
                  <img
                    src=${tf.qr}
                    alt="QR-Code für die Authenticator-App"
                    width="180"
                    height="180"
                    style=${{ marginTop: 'var(--dv-space-xs)', background: 'var(--dv-color-paper)', borderRadius: 'var(--dv-radius-sm)' }}
                  />
                  <div
                    class="crop num"
                    style=${{ marginTop: 'var(--dv-space-xs)', display: 'grid', gridTemplateColumns: 'repeat(2, auto)', gap: 'var(--dv-space-3xs) var(--dv-space-md)' }}
                  >
                    ${tf.backup.map((c) => html`<span key=${c}>${c}</span>`)}
                  </div>
                </div>
                <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)' }}>
                  <input
                    class="input"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    placeholder="Code"
                    aria-label="Code aus der App"
                    required
                    value=${tf.code}
                    onInput=${(e) => setTf({ ...tf, code: e.target.value })}
                  /><button class="btn sm primary">Aktivieren</button>
                </div>
              </form>`
            : tf.step === 'done'
              ? html`<div class="srow">
                  <div>
                    <div class="n">Aktiv</div>
                    <div class="d">Ab der nächsten Anmeldung wird ein Code abgefragt.</div>
                  </div>
                </div>`
              : html`<form class="srow" onSubmit=${startTf}>
                  <div>
                    <div class="n">Aus</div>
                    <div class="d">
                      Mit Passwort bestätigen, dann eine Authenticator-App verbinden.
                    </div>
                  </div>
                  <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)' }}>
                    <input
                      class="input"
                      type="password"
                      autocomplete="current-password"
                      placeholder="Passwort"
                      aria-label="Passwort"
                      required
                      value=${tf.password}
                      onInput=${(e) => setTf({ ...tf, password: e.target.value })}
                    /><button class="btn sm">Einrichten</button>
                  </div>
                </form>`
    }
  </${Fragment}>`;
}
