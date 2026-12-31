// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Name, ways to sign in, sessions and the own data. */
import { Fragment, useEffect, useState } from 'react';

import { api } from '../../api/client.js';
import {
  addPasskey,
  authClient,
  newRecoveryCodes,
  ownerError,
  removePasskey,
  signInProtection,
} from '../../api/session.js';
import { Badge, Btn, Field } from '../../components/kit.js';
import { AppForm, OwnerForm, RecoveryCodes, useSubmit } from '../../components/signInMethods.js';
import { errorText } from '../../i18n.js';
import { BASE, Icon, html } from '../../lib/html.js';
import { browserName } from '../../lib/userAgent.js';
import { useApp } from '../../state/context.js';
import { Group, Row } from './row.js';

const dayOf = (at) =>
  new Date(at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const momentOf = (at) =>
  new Date(at).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
/** Only where the operator requires one of the two, the last one stays. */
const BOTH = 'Zur Anmeldung gehört immer ein Passkey oder die Zwei-Faktor-Anmeldung. ';

const Item = ({ icon, n, d, children }) =>
  html`<div class="srow item">
    <${Icon} n=${icon} s=${18} />
    <div>
      <div class="n">${n}</div>
      <div class="d">${d}</div>
    </div>
    ${children}
  </div>`;

/** Why something is not possible yet, and the button that leads on. */
const FirstDo = ({ text, cta, go, cancel }) =>
  html`<div class="panel sub">
    <span>${text}</span>
    <div class="chips"><${Btn} kind="sm primary" onClick=${go}>${cta}</${Btn}><${Btn} kind="sm" onClick=${cancel}>Abbrechen</${Btn}></div>
  </div>`;

function NameForm() {
  const { S, A } = useApp();
  const [name, setName] = useState(S.user.name);
  const { busy, submit } = useSubmit(async () => {
    const next = name.trim();
    const { error } = await authClient.updateUser({ name: next });
    if (error) {
      A.toast('Name nicht geändert. Bitte versuchen Sie es noch einmal.');
      return;
    }
    setName(next);
    A.renamed(next);
    A.toast('Name geändert.');
  });
  return html`<form class="srow" onSubmit=${submit}>
    <div><label class="n" for="own-name">Name</label><div class="d">So erscheinen Sie für andere.</div></div>
    <div class="namef"><input id="own-name" class="input" autocomplete="name" required maxLength="80" value=${name} onInput=${(e) => setName(e.target.value)} /><${Btn} kind="primary" type="submit" disabled=${busy || !name.trim() || name.trim() === S.user.name}>Speichern</${Btn}></div>
  </form>`;
}

function PasswordForm({ done, cancel }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const { busy, error, submit } = useSubmit(async () => {
    const { error: refused } = await authClient.changePassword({
      currentPassword: current,
      newPassword: next,
      revokeOtherSessions: true,
    });
    if (refused?.code === 'INVALID_PASSWORD') throw new Error('Das aktuelle Passwort stimmt nicht.');
    if (refused?.status === 429) throw new Error(ownerError(refused));
    if (refused)
      throw new Error('Das neue Passwort erfüllt die Regeln nicht oder ist aus Datenlecks bekannt.');
    done();
  });
  return html`<form class="panel sub" onSubmit=${submit}>
    <${Field} label="Aktuelles Passwort"><input class="input" type="password" autocomplete="current-password" required autoFocus value=${current} onInput=${(e) => setCurrent(e.target.value)} /></${Field}>
    <${Field} label="Neues Passwort"><input class="input" type="password" autocomplete="new-password" required value=${next} onInput=${(e) => setNext(e.target.value)} /></${Field}>
    ${error && html`<p class="err" role="alert">${error}</p>`}
    <div class="chips"><${Btn} kind="sm primary" type="submit" disabled=${busy}>Passwort ändern</${Btn}><${Btn} kind="sm" onClick=${cancel}>Abbrechen</${Btn}></div>
  </form>`;
}

/** `reload` counts up when the password was changed, which ends the other sessions. */
function Sessions({ reload }) {
  const { A } = useApp();
  const [items, setItems] = useState(null);
  const [current, setCurrent] = useState(null);
  const load = async () => {
    const [list, own] = await Promise.all([authClient.listSessions(), authClient.getSession()]);
    setCurrent(own.data?.session.token);
    setItems(
      (list.data ?? []).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    );
  };
  useEffect(() => {
    load().catch(() => setItems([]));
  }, [reload]);
  const end = async (request, text) => {
    const { error } = await request;
    A.toast(error ? 'Nicht abgemeldet. Bitte versuchen Sie es noch einmal.' : text);
    await load();
  };
  if (!items) return html`<p class="muted">Wird geladen …</p>`;
  const mine = items.filter((s) => s.token === current);
  const others = items.filter((s) => s.token !== current);
  return html`<${Fragment}>
    ${[...mine, ...others].map((s) => {
      const name = browserName(s.userAgent);
      return html`<div key=${s.token} class="srow session">
        <div>
          <div class="n">${name}${s.token === current && html`<${Badge} tone="ok">Diese Sitzung</${Badge}>`}</div>
          <div class="d">angemeldet ${momentOf(s.createdAt)}${s.token === current ? '' : ` · zuletzt aktiv ${dayOf(s.updatedAt)}`}${s.ipAddress ? ` · ${s.ipAddress}` : ''}</div>
          <div class="d ua">${s.userAgent}</div>
        </div>
        ${s.token !== current && html`<${Btn} kind="sm" aria-label=${`${name} abmelden`} onClick=${() => end(authClient.revokeSession({ token: s.token }), `${name} ist abgemeldet.`)}>Abmelden</${Btn}>`}
      </div>`;
    })}
    ${
      others.length > 0 &&
      html`<${Row} n="Alle anderen Sitzungen" d="Wenn Sie ein Gerät verloren haben oder eine Sitzung nicht kennen."><${Btn} kind="sm danger" onClick=${() => A.ask('Alle anderen Sitzungen abmelden?', 'Nur diese hier bleibt angemeldet.', () => end(authClient.revokeOtherSessions(), 'Andere Sitzungen sind abgemeldet.'), 'Abmelden')}>Alle anderen abmelden</${Btn}></${Row}>`
    }
  </${Fragment}>`;
}

function OwnData({ form, flip, shut, byEmail }) {
  const { A } = useApp();
  const ask = async (path, body, raw) => {
    try {
      return await api('/account/' + path, { method: 'POST', body, raw });
    } catch (e) {
      throw new Error(raw && e.status === 403 ? 'Das Passwort stimmt nicht.' : errorText(e, e.message));
    }
  };
  const download = async (proof) => {
    const file = await (await ask('export', proof, true)).blob();
    const url = URL.createObjectURL(file);
    Object.assign(document.createElement('a'), { href: url, download: 'docuvate-daten.zip' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    shut();
    A.toast('Ihre Daten sind heruntergeladen.');
  };
  const remove = async (proof) => {
    await ask('delete', proof);
    location.assign(BASE);
  };
  return html`<${Fragment}>
    <${Group} n="Datenauskunft" d="Eine Kopie von allem, was zu Ihrem Konto gespeichert ist, als ZIP-Datei (Art. 15 DSGVO)." act=${html`<${Btn} kind="sm" icon="download" aria-expanded=${form === 'export'} onClick=${flip('export')}>Kopie herunterladen</${Btn}>`}>
      ${form === 'export' && html`<${OwnerForm} byEmail=${byEmail} text="Zum Bestätigen eingeben. Der Download startet danach." cta="Kopie herunterladen" go=${download} cancel=${shut} />`}
    </${Group}>
    <${Group} n="Konto löschen" d="Löscht Ihr Konto endgültig." act=${html`<${Btn} kind="sm danger" aria-expanded=${form === 'delete'} onClick=${flip('delete')}>Konto löschen</${Btn}>`}>
      ${form === 'delete' && html`<${OwnerForm} byEmail=${byEmail} text="Sie werden überall abgemeldet, und Ihre Passkeys, Zugriffsschlüssel und Ihr Kalender-Link gelten nicht mehr. Gehört der Arbeitsbereich Ihnen, werden auch alle Dokumente darin gelöscht. Das lässt sich nicht rückgängig machen." cta="Konto endgültig löschen" danger go=${remove} cancel=${shut} />`}
    </${Group}>
  </${Fragment}>`;
}

export function Account() {
  const { S, A } = useApp();
  const [state, setState] = useState(null); // how this account can be signed in to
  const [keys, setKeys] = useState([]);
  const [form, setForm] = useState(null); // which form is open; only one at a time
  const [codes, setCodes] = useState(null); // { at, list }
  const [uri, setUri] = useState('');
  const [passwordChanges, setPasswordChanges] = useState(0);
  const load = async () => {
    const [protection, passkeys] = await Promise.all([
      signInProtection(),
      authClient.passkey.listUserPasskeys(),
    ]);
    setKeys(passkeys.data ?? []);
    setState(protection);
  };
  useEffect(() => {
    load().catch((e) => A.toast(e.message));
  }, []);
  const shut = () => setForm(null);
  const flip = (f) => () => {
    if (codes) A.toast('Sichern Sie zuerst Ihre Wiederherstellungscodes.');
    else setForm(form === f ? null : f);
  };
  if (!state) return html`<p class="muted">Wird geladen …</p>`;
  const { twoFactor, hasPassword, recoveryCodes, required } = state;
  const owner = { byEmail: !hasPassword, cancel: shut };
  const renew = async (proof, at) => {
    setCodes({ at, list: await newRecoveryCodes(proof) });
    shut();
  };
  const kept = (text) => async () => {
    setCodes(null);
    if (text) A.toast(text);
    await load();
  };
  /** A new app replaces the connected one; until it is connected, the next sign-in asks to set one up. */
  const connect = async (proof) => {
    if (twoFactor) {
      const { error } = await authClient.twoFactor.disable(proof);
      if (error) throw new Error(ownerError(error));
    }
    const { data, error } = await authClient.twoFactor.enable(proof);
    if (error) throw new Error(ownerError(error));
    setUri(data.totpURI);
    setForm({ proof });
    await load();
  };
  const verify = async (code) => {
    const { error } = await authClient.twoFactor.verifyTotp({ code });
    if (error) throw new Error('Der Code stimmt nicht.');
    await load();
    await renew(form.proof, 'app');
  };
  const switchOff = async (proof) => {
    const { error } = await authClient.twoFactor.disable(proof);
    if (error) throw new Error(ownerError(error));
    shut();
    A.toast('Zwei-Faktor-Anmeldung ist aus.');
    await load();
  };
  const addKey = async (proof) => {
    await addPasskey(proof, browserName(navigator.userAgent));
    shut();
    A.toast('Passkey angelegt.');
    await load();
  };
  const removeKey = (key) => async (proof) => {
    await removePasskey(proof, key.id);
    shut();
    A.toast(`Passkey „${key.name || 'Passkey'}“ entfernt.`);
    await load();
  };
  return html`<${Fragment}>
    <${NameForm} />
    <div class="srow"><div><div class="n">E-Mail</div><div class="d">Damit melden Sie sich an. Sie lässt sich nicht ändern.</div></div><span class="mailv">${S.user.email}</span></div>

    <div class="section-t">Anmeldung</div>
    ${
      hasPassword &&
      html`<${Fragment}>
      <p class="muted">${required ? 'Sie melden sich entweder mit einem Passkey an oder mit Passwort und Code aus der App. Eins von beiden ist immer eingerichtet.' : 'Ein Passkey oder ein Code aus der App schützt Ihr Konto zusätzlich. Sobald eins davon eingerichtet ist, reicht das Passwort allein nicht mehr.'}</p>
      <${Group} n="Passwort" d="Nach dem Ändern sind Ihre anderen Sitzungen abgemeldet." act=${html`<${Btn} kind="sm" aria-expanded=${form === 'password'} onClick=${flip('password')}>Ändern</${Btn}>`}>
        ${
          form === 'password' &&
          html`<${PasswordForm} cancel=${shut} done=${() => {
            shut();
            setPasswordChanges(passwordChanges + 1);
            A.toast('Passwort geändert. Andere Sitzungen sind abgemeldet.');
          }} />`
        }
      </${Group}>
      <${Group} n="Zwei-Faktor-Anmeldung" badge=${html`<${Badge} tone=${twoFactor ? 'ok' : ''}>${twoFactor ? 'Aktiv' : 'Aus'}</${Badge}>`} d=${twoFactor ? 'Nach dem Passwort wird ein Code abgefragt.' : 'Schützt Ihr Konto zusätzlich mit einem Code aus einer App auf dem Telefon.'} act=${html`<${Btn} kind=${twoFactor ? 'sm danger' : 'sm'} aria-expanded=${form === 'app'} onClick=${flip('app')}>${twoFactor ? 'Ausschalten' : 'Einrichten'}</${Btn}>`}>
        ${
          form !== 'app'
            ? null
            : !twoFactor
              ? html`<${OwnerForm} ...${owner} text="Mit Passwort bestätigen, dann die App verbinden." cta="Weiter" go=${connect} />`
              : keys.length
                ? html`<${OwnerForm} ...${owner} text="Zum Ausschalten Passwort eingeben. Danach melden Sie sich nur noch mit Passkey an." cta="Ausschalten" danger go=${switchOff} />`
                : required
                  ? html`<${FirstDo} text=${BOTH + 'Fügen Sie zuerst einen Passkey hinzu, dann können Sie sie ausschalten.'} cta="Passkey hinzufügen" go=${flip('add')} cancel=${shut} />`
                  : html`<${OwnerForm} ...${owner} text="Zum Ausschalten Passwort eingeben. Danach reicht zum Anmelden das Passwort." cta="Ausschalten" danger go=${switchOff} />`
        }
        ${twoFactor && html`<${Item} icon="smartphone" n="Authenticator-App" d="Zeigt alle 30 Sekunden einen neuen Code."><${Btn} kind="sm" aria-expanded=${form === 'renew-app'} onClick=${flip('renew-app')}>Neu verbinden</${Btn}></${Item}>`}
        ${form === 'renew-app' && html`<${OwnerForm} ...${owner} text="Für ein neues Telefon. Die bisherige App gilt danach nicht mehr." cta="Weiter" go=${connect} />`}
        ${form?.proof && html`<${AppForm} uri=${uri} go=${verify} cancel=${shut} />`}
        ${codes?.at === 'app' && html`<${RecoveryCodes} codes=${codes.list} cta="Einrichtung abschließen" done=${kept('Zwei-Faktor-Anmeldung ist aktiv.')} />`}
      </${Group}>
      </${Fragment}>`
    }
    <${Group} n="Passkeys" badge=${html`<${Badge} tone=${keys.length ? 'ok' : ''}>${keys.length ? `${keys.length} aktiv` : 'Keiner'}</${Badge}>`} d="Anmelden ohne Passwort, mit Fingerabdruck, Gesicht oder Geräte-PIN." act=${html`<${Btn} kind="sm" icon="fingerprint" aria-expanded=${form === 'add'} onClick=${flip('add')}>Passkey hinzufügen</${Btn}>`}>
      ${form === 'add' && html`<${OwnerForm} ...${owner} text="Zum Bestätigen eingeben. Danach fragt Ihr Gerät nach Fingerabdruck, Gesicht oder PIN." cta="Weiter" go=${addKey} />`}
      ${keys.map(
        (k) => html`<${Fragment} key=${k.id}>
          <${Item} icon="fingerprint" n=${k.name || 'Passkey'} d=${'angelegt ' + dayOf(k.createdAt)}><${Btn} kind="sm danger" aria-expanded=${form === k.id} aria-label=${`${k.name || 'Passkey'} entfernen`} onClick=${flip(k.id)}>Entfernen</${Btn}></${Item}>
          ${
            form !== k.id
              ? null
              : required && hasPassword && !twoFactor && keys.length === 1
                ? html`<${FirstDo} text=${BOTH + 'Das ist Ihr letzter Passkey. Richten Sie zuerst die Zwei-Faktor-Anmeldung ein oder fügen Sie einen anderen Passkey hinzu.'} cta="Zwei-Faktor einrichten" go=${flip('app')} cancel=${shut} />`
                : html`<${OwnerForm} ...${owner} text=${`Passkey „${k.name || 'Passkey'}“ entfernen? Mit ihm können Sie sich danach nicht mehr anmelden.${hasPassword && !twoFactor && keys.length === 1 ? ' Zum Anmelden reicht dann das Passwort.' : ''}`} cta="Entfernen" danger go=${removeKey(k)} />`
          }
        </${Fragment}>`
      )}
    </${Group}>
    <${Group} n="Wiederherstellungscodes" badge=${html`<${Badge} tone=${recoveryCodes ? '' : 'warn'}>${recoveryCodes ? `${recoveryCodes} übrig` : 'Noch keine'}</${Badge}>`} d="Für die Anmeldung, wenn Passwort, Telefon oder Passkey fehlt." act=${html`<${Btn} kind="sm" aria-expanded=${form === 'codes'} onClick=${flip('codes')}>Neue Codes erzeugen</${Btn}>`}>
      ${form === 'codes' && html`<${OwnerForm} ...${owner} text="Zum Bestätigen eingeben. Die bisherigen Codes gelten danach nicht mehr." cta="Codes erzeugen" go=${(proof) => renew(proof, 'own')} />`}
      ${codes?.at === 'own' && html`<${RecoveryCodes} codes=${codes.list} cta="Fertig" done=${kept()} />`}
    </${Group}>

    <div class="section-t">Aktive Sitzungen</div>
    <${Sessions} reload=${passwordChanges} />

    <div class="section-t">Ihre Daten</div>
    <${OwnData} form=${form} flip=${flip} shut=${shut} byEmail=${!hasPassword} />
  </${Fragment}>`;
}
