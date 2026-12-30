// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Connector list. */
import { Fragment, useEffect, useState } from 'react';

import { Btn, Head, InlineName, Menu, Page } from '../../components/kit.js';
import { Filter, ListBar, NoHits, Note } from '../../components/parts.js';
import { api } from '../../api/client.js';
import { connectorNotice } from '../../extensions.js';
import { errorText, t } from '../../i18n.js';
import { fmtDate } from '../../lib/format.js';
import { Icon, html } from '../../lib/html.js';
import { matches } from '../../lib/values.js';
import { useApp } from '../../state/context.js';
import { can } from '../../state/model.js';
import { ConnectorSources, PaperlessImport, SCOPE_PLUGINS } from './imports.js';
import { ConnectorSetup, GMAIL_PRESET, SftpInbox, sftpTitle, useSftpInbox } from './setup.js';

/* ---------- connectors ---------- */
const PLUGIN_ICON = {
  gmail: 'mail',
  outlook: 'mail',
  imap: 'inbox',
  paperless: 'archive',
  home_assistant: 'house',
  amazon_s3: 'cloud',
  sftp_fetch: 'server',
};

/** A connector that does both stands in both parts. */
const SIDES = [
  ['source', 'Eingang', 'Von hier holt Docuvate neue Dokumente ab.'],
  ['sink', 'Ausgang', 'Hierhin gibt Docuvate Dokumente und Daten weiter.'],
];

export const pluginName = (p) => t(p.labelKey) || p.id;

export function Connectors() {
  const { S, A } = useApp();
  const inbox = useSftpInbox();
  const [q, setQ] = useState('');
  const [data, setData] = useState(null);
  const [setup, setSetup] = useState(null);
  const [edit, setEdit] = useState(null);
  const [notice, setNotice] = useState(null);
  const [sources, setSources] = useState(null);
  const [paperless, setPaperless] = useState(null);
  const load = () =>
    Promise.all([api('/connectors/catalog'), api('/connectors/installations')])
      .then(([c, i]) =>
        setData({
          plugins: c.plugins,
          admin: !!c.viewerIsServerAdmin,
          installs: i.installations ?? [],
        })
      )
      .catch((e) => setData({ error: e.message }));
  useEffect(() => {
    load();
    connectorNotice({ api, user: S.user, errorText }).then(setNotice);
    const q = new URLSearchParams(location.search);
    if (q.get('oauth') === 'success') A.toast('Konto verbunden.');
    else if (q.get('oauth') === 'error') A.toast('Verbindung abgebrochen.');
  }, []);
  const reset = () => {
    setQ('');
    A.keepView({ connectorSides: [] });
  };
  const plugin = (id) => data?.plugins?.find((p) => p.id === id);
  async function rename(c, name) {
    try {
      await api(`/connectors/installations/${c.id}`, {
        method: 'PATCH',
        body: { displayName: name },
      });
      await load();
    } catch (e) {
      A.toast('Nicht gespeichert: ' + e.message);
    }
  }
  async function remove(c) {
    try {
      await api(`/connectors/installations/${c.id}`, { method: 'DELETE' });
      A.toast(`„${c.displayName}“ getrennt. Importierte Dokumente bleiben.`);
      setEdit(null);
      load();
    } catch (e) {
      A.toast('Nicht getrennt: ' + e.message);
    }
  }
  const connect = async (k) => {
    if (notice?.locked) return notice.open();
    try {
      if (k.id !== 'gmail') return setSetup(await api('/connectors/plugins/' + k.id));
      const [imap, gmail] = await Promise.all([
        api('/connectors/plugins/imap'),
        api('/connectors/plugins/gmail'),
      ]);
      setSetup({ ...imap, preset: GMAIL_PRESET, oauthAlternative: gmail });
    } catch (e) {
      A.toast(e.message);
    }
  };
  const typeName = (c) => (plugin(c.pluginId) ? pluginName(plugin(c.pluginId)) : c.pluginId);
  /** Name, facts and actions of a connection; card and row only place them differently. */
  const connection = (c, side) => ({
    key: c.id,
    icon: PLUGIN_ICON[c.pluginId] ?? 'plug',
    name:
      edit === side + c.id
        ? html`<${InlineName}
            label="Name"
            value=${c.displayName}
            save=${async (name) => {
              if (!name.trim()) return 'Bitte einen Namen eingeben.';
              if (name.trim() !== c.displayName) await rename(c, name.trim());
              return null;
            }}
            close=${() => setEdit(null)}
          />`
        : html`<b>${c.displayName}</b>`,
    small: `${typeName(c)}${c.enabled === false ? ' · pausiert' : ''} · seit ${fmtDate(c.createdAt.slice(0, 10))}${c.sync?.lastRunAt ? ' · zuletzt abgerufen ' + fmtDate(c.sync.lastRunAt.slice(0, 10)) : ''}`,
    text: c.sync?.lastErrorKey
      ? html`<span class="error-t" role="status"
          >${t(c.sync.lastErrorKey) || c.sync.lastErrorKey}</span
        >`
      : null,
    action: !can(S, 'connectors.edit') ? null : SCOPE_PLUGINS.includes(c.pluginId)
      ? html`<${Btn} onClick=${() => setSources(c)}>Quellen</${Btn}>`
      : c.pluginId === 'paperless'
        ? html`<${Btn} onClick=${() => setPaperless(c)}>Import</${Btn}>`
        : null,
    menu: html`<${Menu}
      label=${'Aktionen für ' + c.displayName}
      items=${[
        can(S, 'connectors.edit') && {
          t: 'Umbenennen',
          icon: 'pencil',
          run: () => setEdit(side + c.id),
        },
        can(S, 'connectors.delete') && {
          t: 'Trennen …',
          icon: 'unplug',
          red: true,
          run: () =>
            A.ask(
              `„${c.displayName}“ trennen?`,
              'Docuvate holt dort nichts mehr ab und gibt nichts mehr weiter. Importierte Dokumente bleiben.',
              () => remove(c),
              'Trennen'
            ),
        },
      ]}
    />`,
  });
  const available = (k) => ({
    key: k.id,
    icon: PLUGIN_ICON[k.id] ?? 'plug',
    name: html`<b>${pluginName(k)}</b>`,
    small: k.capabilities.length > 1 ? 'Eingang und Ausgang' : null,
    text: t(k.descriptionKey),
    action: can(S, 'connectors.create') && html`<${Btn} onClick=${() => connect(k)}>${
      data.installs.some((c) => c.pluginId === k.id) && ['gmail', 'outlook', 'imap'].includes(k.id)
        ? 'Weiteres Konto verbinden'
        : 'Einrichten'
    }</${Btn}>`,
  });
  const card = (x) =>
    html`<div key=${x.key} class="box schc">
      <span class="tc-h"
        ><span class="ic"><${Icon} n=${x.icon} s=${18} /></span
        ><span class="tc-n">${x.name}${x.small ? html`<small>${x.small}</small>` : null}</span
        >${x.menu}</span
      >${x.text ? html`<span>${x.text}</span>` : null}${x.action ? html`<div>${x.action}</div>` : null}
    </div>`;
  const row = (x) =>
    html`<div key=${x.key} class="row">
      <span class="ic"><${Icon} n=${x.icon} s=${18} /></span>
      <div>
        ${x.name}${x.small ? html`<small>${x.small}</small>` : null}${x.text ? html`<small>${x.text}</small>` : null}
      </div>
      ${x.action ? html`<span class="more">${x.action}</span>` : null}${x.menu}
    </div>`;
  const view = S.settings.connectorsView ?? 'cards';
  const entries = (list) =>
    view === 'cards'
      ? html`<div class="tgrid">${list.map(card)}</div>`
      : html`<div class="rows ents box0">${list.map(row)}</div>`;

  const sides = S.settings.connectorSides ?? [];
  const inboxNamed = matches(q, sftpTitle());
  const accounts = inbox.accounts?.filter(
    (a) => inboxNamed || matches(q, a.displayName, a.username)
  );
  const parts = (data?.plugins ? SIDES : [])
    .filter(([side]) => !sides.length || sides.includes(side))
    .map(([side, title, text]) => {
      const all = data.plugins.filter((k) => k.capabilities.includes(side));
      return {
        side,
        title,
        text,
        installs: data.installs.filter(
          (c) => all.some((k) => k.id === c.pluginId) && matches(q, c.displayName, typeName(c))
        ),
        plugins: !can(S, 'connectors.create') ? [] : all.filter((k) => matches(q, pluginName(k), t(k.descriptionKey))),
        inbox: side === 'source' && (inboxNamed || accounts?.length > 0),
      };
    })
    .filter((p) => p.installs.length || p.plugins.length || p.inbox);
  return html`<${Fragment}><${Page} crumbs=${[{ t: 'Konnektoren' }]}><${Head} title="Konnektoren" text="Woher Dokumente kommen und wohin veröffentlichte Daten gehen." />
    ${
      !data
        ? html`<p class="soft">Wird geladen …</p>`
        : data.error
          ? html`<${Note} tone="err">Konnektoren konnten nicht geladen werden: ${data.error}</${Note}>`
          : html`<${ListBar}
              label="Konnektoren durchsuchen"
              q=${q}
              setQ=${setQ}
              view=${view}
              setView=${(v) => A.keepView({ connectorsView: v })}
            ><${Filter}
              label="Richtung"
              value=${sides}
              set=${(side) =>
                A.keepView({
                  connectorSides: sides.includes(side)
                    ? sides.filter((x) => x !== side)
                    : [...sides, side],
                })}
              items=${SIDES}
            /></${ListBar}>`
    }
    ${notice ? html`<${Note} acts=${html`<${Btn} kind="primary" onClick=${notice.open}>${notice.action}</${Btn}>`}>${notice.text}</${Note}>` : null}
    ${data?.plugins && !parts.length ? html`<${NoHits} text=${sides.length === 1 ? 'Kein Konnektor passt zu Suche und Filter.' : 'Kein Konnektor passt zur Suche.'} reset=${reset} resetLabel=${sides.length === 1 ? 'Suche und Filter zurücksetzen' : undefined} />` : null}
    ${parts.map(
      (p) =>
        html`<section key=${p.side} class="cpart">
          <h2>${p.title}</h2>
          <p class="soft">${p.text}</p>
          ${
            p.installs.length
              ? html`<${Fragment}><h3 class="section-t">Meine Verbindungen</h3>
                  ${entries(p.installs.map((c) => connection(c, p.side)))}</${Fragment}>`
              : null
          }
          ${p.inbox ? html`<${SftpInbox} server=${inbox.server} accounts=${accounts} any=${inbox.accounts?.length > 0} load=${inbox.load} locked=${notice?.locked ? notice.open : null} />` : null}
          ${
            p.plugins.length
              ? html`<${Fragment}><h3 class="section-t">Verfügbar</h3>
                  ${entries(p.plugins.map(available))}</${Fragment}>`
              : null
          }
        </section>`
    )}
  </${Page}>
  ${
    setup &&
    html`<${ConnectorSetup} key=${setup.id + (setup.preset ? ':preset' : '')} plugin=${setup} admin=${data?.admin} onClose=${() => setSetup(null)} onDone=${() => {
      setSetup(null);
      load();
    }} />`
  }
  ${
    sources &&
    html`<${ConnectorSources} inst=${sources} onClose=${() => setSources(null)} onSaved=${() => {
      setSources(null);
      load();
    }} />`
  }
  ${paperless && html`<${PaperlessImport} inst=${paperless} onClose=${() => setPaperless(null)} />`}</${Fragment}>`;
}
