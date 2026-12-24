// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Settings and administration pages. */
import { Fragment, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { Seg, Switch } from '../../components/kit.js';
import { Select } from '../../components/select.js';
import { api } from '../../api/client.js';
import { Topbar } from '../../components/shell.js';
import { NotFound } from '../../components/ui.js';
import { availableSections, loadVersions, loadWebExtension } from '../../extensions.js';
import { errorText } from '../../i18n.js';
import { utcOffset } from '../../lib/format.js';
import { BASE, Icon, html } from '../../lib/html.js';
import { nav } from '../../lib/router.js';
import { useApp } from '../../state/context.js';
import { MarketReview } from '../marketplace.js';
import { AccountSecurity } from './account.js';
import { AuditLog, Members } from './admin.js';
import { ApiAccess } from './apiAccess.js';
import { MlPipelineAdmin } from './mlPipeline.js';

/* Personal access tokens for the REST API and the MCP endpoint (AI assistants). */
/* A settings section contributed by the optional extension script (see extensions.js). */
function ExtSection({ section }) {
  const { S, A } = useApp();
  const box = useRef(null);
  useEffect(() => {
    if (!box.current) return undefined;
    const roots = [];
    const cleanup = section.mount(box.current, {
      api,
      toast: A.toast,
      ask: A.ask,
      user: S.user,
      errorText,
      select: (props) => {
        const node = document.createElement('span');
        node.style.display = 'contents';
        roots.push(createRoot(node));
        roots.at(-1).render(html`<${Select} ...${props} />`);
        return node;
      },
    });
    return () => {
      if (typeof cleanup === 'function') cleanup();
      roots.forEach((x) => x.unmount());
    };
  }, [section]);
  return html`<div ref=${box}></div>`;
}

/** Reminders and due days follow this zone, not the one of the server. */
function TimeZoneRow({ Row }) {
  const { A } = useApp();
  const [zone, setZone] = useState(null);
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
  useEffect(() => {
    api('/deadline-reminders')
      .then((r) => setZone(r.timeZone))
      .catch(() => {});
  }, []);
  if (!zone) return null;
  const save = async (timeZone) => {
    try {
      setZone((await api('/deadline-reminders', { method: 'PUT', body: { timeZone } })).timeZone);
      A.toast('Gespeichert.');
    } catch (e) {
      A.toast('Nicht gespeichert: ' + e.message);
    }
  };
  const zones = [...new Set([device, zone, ...Intl.supportedValuesOf('timeZone')])];
  return html`<${Row} n="Zeitzone" d="Erinnerungen kommen morgens nach dieser Uhr." scope="me"><${Select} aria-label="Zeitzone" value=${zone} set=${save} options=${zones.map((z) => [z, `${z.replace(/_/g, ' ')} (${utcOffset(z)}${z === device ? ', dieses Gerät' : ''})`])} /></${Row}>`;
}

/** What this server runs, for support and after an update; an extension adds its own line. */
function VersionRow({ Row }) {
  const { S } = useApp();
  const [versions, setVersions] = useState([]);
  useEffect(() => {
    loadVersions({ api, user: S.user }).then(setVersions);
  }, []);
  if (!versions.length) return null;
  return html`<${Row} n="Version" d="Installierte Version und ihr Git-Commit.">${versions.map(
    (v) =>
      html`<div key=${v.label}>
        ${v.label} <span class="num">${v.version}</span>${
          v.revision
            ? html` · <span class="num" title=${v.revision}>${v.revision.slice(0, 7)}</span>`
            : null
        }
      </div>`
  )}</${Row}>`;
}

/* Addresses of the previous app that people may have bookmarked. */
const SETTINGS_ALIAS = {
  'document-analysis': 'analysis',
  extraction: 'analysis',
  security: 'account',
  profile: 'account',
  'access-tokens': 'api',
};

export function Settings({ sub, area = 'settings' }) {
  const { S, A } = useApp();
  const cfg = S.settings;
  const [hw, setHw] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loadedExts, setExts] = useState(null);
  const exts = loadedExts ?? [];
  const loadAdmin = () =>
    api('/admin/access')
      .then((a) =>
        a.isAdministrator ? api('/admin/users').then((u) => setAdmin(u.users)) : setAdmin(false)
      )
      .catch(() => setAdmin(false));
  useEffect(() => {
    api('/settings/hardware')
      .then(setHw)
      .catch(() => {});
    loadAdmin();
    loadWebExtension()
      .then((m) =>
        availableSections(m?.settingsSections ?? [], { api, user: S.user }).then(setExts)
      )
      .catch(() => setExts([]));
  }, []);
  const save = A.saveSettings;
  const SETTINGS_CATS = [
    ['general', 'Allgemein', 'sliders-horizontal'],
    ['analysis', 'Dokumentanalyse', 'scan-text'],
    ['account', 'Konto und Sicherheit', 'user'],
    ['api', 'API und KI-Assistenten', 'plug-zap'],
    ...exts
      .filter((x) => x.scope !== 'admin')
      .map((x) => ['ext:' + x.id, x.label, x.icon || 'puzzle']),
  ];
  const ADMIN_CATS = admin
    ? [
        ['admin', 'Benutzer der Instanz', 'users'],
        ['marketplace-review', 'Marktplatz-Einreichungen', 'store'],
        ['audit', 'Protokoll', 'scroll-text'],
        ['ml-pipeline', 'ML-Pipeline', 'cpu'],
        ...exts
          .filter((x) => x.scope === 'admin')
          .map((x) => ['ext:' + x.id, x.label, x.icon || 'puzzle']),
      ]
    : [];
  const seg = (k) => (k === 'admin' ? 'users' : k.replace(/^ext:/, ''));
  const CATS = area === 'admin' ? ADMIN_CATS : SETTINGS_CATS;
  // Old links such as /settings/waitlist lead to the administration area.
  useEffect(() => {
    if (
      area === 'settings' &&
      sub &&
      ADMIN_CATS.some((c) => seg(c[0]) === sub || (sub === 'admin' && c[0] === 'admin'))
    )
      nav('admin/' + (sub === 'admin' ? 'users' : sub), { replace: true });
  }, [area, sub, ADMIN_CATS.length]);
  const known = CATS.find((c) => seg(c[0]) === sub);
  const alias = area === 'settings' ? SETTINGS_ALIAS[sub] : null;
  useEffect(() => {
    if (alias) nav('settings/' + alias, { replace: true });
  }, [alias]);
  const cat = (known || CATS[0] || ['general'])[0];
  const setCat = (k) => nav(area + '/' + seg(k));
  const Row = ({ n, d, scope, children }) =>
    html`<div class="srow">
      <div>
        <div class="n">
          ${n}${
            scope &&
            html`<span class=${'scope ' + { me: 'sc-me', ws: 'sc-ws', admin: 'sc-admin' }[scope]}
              >${{ me: 'Nur für mich', ws: 'Arbeitsbereich', admin: 'Administration' }[scope]}</span
            >`
          }
        </div>
        <div class="d">${d}</div>
      </div>
      <div>${children}</div>
    </div>`;
  const body =
    {
      general: html`<${Row} n="Sprache" d="Oberfläche und Datumsformate." scope="me"><${Select} aria-label="Sprache" value=${cfg.locale || 'de'} set=${(locale) => save({ locale })} options=${[
        ['de', 'Deutsch'],
        ['en', 'English'],
      ]} /></${Row}>
      <${Row} n="Darstellung" d="„System“ folgt der Einstellung Ihres Geräts." scope="me"><${Seg} label="Darstellung" value=${S.theme} set=${A.setTheme} items=${[
        ['light', 'Hell'],
        ['dark', 'Dunkel'],
        ['system', 'System'],
      ]} /></${Row}><${TimeZoneRow} Row=${Row} /><${VersionRow} Row=${Row} />`,
      analysis: html`<${Row} n="Unsichere Werte zurückhalten" d="Werte unter der kalibrierten Schwelle werden zu Aufgaben, statt direkt in die Daten zu gehen." scope="ws"><${Switch} on=${cfg.fieldExtractionConfidenceGateEnabled !== false} set=${(v) => save({ fieldExtractionConfidenceGateEnabled: v })} label="Schwelle" /></${Row}>
      <${Row} n="Hardware" d="Docuvate rechnet lokal; eine GPU ist nicht nötig." scope="ws"><span class="num">${hw ? (hw.gpuAvailable ? 'GPU verfügbar' : 'CPU') : '—'}</span></${Row}>`,
      account: html`<${Row} n="Name" d="" scope="me"><span>${S.user?.name ?? '—'}</span></${Row}><${Row} n="E-Mail" d="" scope="me"><span>${S.user?.email ?? '—'}</span></${Row}>
      <${AccountSecurity} />`,
      api: html`<${ApiAccess} />`,
      admin: html`<${Members} users=${admin} reload=${loadAdmin} />`,
      'marketplace-review': html`<${MarketReview} />`,
      audit: html`<${AuditLog} users=${admin} />`,
      'ml-pipeline': html`<${MlPipelineAdmin} toast=${A.toast} />`,
    }[cat] ??
    (cat.startsWith('ext:') && exts.find((x) => 'ext:' + x.id === cat)
      ? html`<${ExtSection} key=${cat} section=${exts.find((x) => 'ext:' + x.id === cat)} />`
      : null);
  const areaTitle = area === 'admin' ? 'Administration' : 'Einstellungen';
  if (area === 'admin' && !admin)
    return html`<${Fragment}><${Topbar} crumbs=${[{ t: areaTitle }]} /><div class="content"><div class="pad"><p class="muted">${admin === null ? 'Wird geladen …' : 'Nur für die Administration dieses Servers.'}</p></div></div></${Fragment}>`;
  // Sections of extensions and of the administration are known only once both have loaded.
  if (sub && !known)
    return loadedExts === null || admin === null || alias
      ? html`<${Fragment}><${Topbar} crumbs=${[{ t: areaTitle }]} /><div class="content"><div class="pad"><p class="muted">Wird geladen …</p></div></div></${Fragment}>`
      : html`<${NotFound}
          crumbs=${[{ t: areaTitle, href: BASE + area }, { t: 'Nicht gefunden' }]}
          back=${area}
          backLabel=${'Zu: ' + areaTitle}
        />`;
  const title = (CATS.find((c) => c[0] === cat) || CATS[0])[1];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: areaTitle }, { t: title }]} /><div class="content" style=${{ overflow: 'hidden' }}><div class="st">
    <nav aria-label=${areaTitle}>${CATS.map(([k, l, ic]) => html`<button key=${k} class=${cat === k ? 'on' : ''} onClick=${() => setCat(k)}><${Icon} n=${ic} s=${15} />${l}</button>`)}</nav>
    <div style=${{ overflow: 'auto' }}><div class="pad" style=${{ maxWidth: 820 }}><h1 style=${{ fontSize: 'var(--dv-font-size-lg)', margin: '0 0 var(--dv-space-sm)' }}>${title}</h1>${body}</div></div>
  </div></div></${Fragment}>`;
}
