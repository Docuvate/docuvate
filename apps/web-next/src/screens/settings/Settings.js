// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Settings and administration pages. */
import { Fragment, useEffect, useRef, useState } from 'react';

import * as Api from '../../api/actions.js';
import { api } from '../../api/client.js';
import { Topbar } from '../../components/shell.js';
import { NotFound, Toggle } from '../../components/ui.js';
import { loadWebExtension } from '../../extensions.js';
import { errorText } from '../../i18n.js';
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
    const cleanup = section.mount(box.current, { api, toast: A.toast, user: S.user, errorText });
    return () => {
      if (typeof cleanup === 'function') cleanup();
    };
  }, [section]);
  return html`<div ref=${box}></div>`;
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
  const [cfg, setCfg] = useState(null);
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
    api('/settings')
      .then(setCfg)
      .catch(() => setCfg({}));
    api('/settings/hardware')
      .then(setHw)
      .catch(() => {});
    loadAdmin();
    loadWebExtension()
      .then((m) => setExts(m?.settingsSections ?? []))
      .catch(() => setExts([]));
  }, []);
  const save = async (patch) => {
    const prev = cfg;
    setCfg({ ...cfg, ...patch });
    try {
      setCfg(await Api.patchSettings(patch));
      A.toast('Gespeichert.');
    } catch (e) {
      setCfg(prev);
      A.toast('Nicht gespeichert: ' + e.message);
    }
  };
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
    html`<div class="srow"><div><div class="n">${n}<span class=${'scope ' + { me: 'sc-me', ws: 'sc-ws', admin: 'sc-admin' }[scope]}>${{ me: 'Nur für mich', ws: 'Arbeitsbereich', admin: 'Administration' }[scope]}</span></div><div class="d">${d}</div></div><div>${children}</div></div>`;
  const body = !cfg
    ? html`<p class="muted">Wird geladen …</p>`
    : ({
        general: html`<${Row} n="Sprache" d="Oberfläche und Datumsformate." scope="me"><select class="input" value=${cfg.locale || 'de'} onChange=${(e) => save({ locale: e.target.value })}><option value="de">Deutsch</option><option value="en">English</option></select></${Row}>
      <${Row} n="Thema" d="Hell oder dunkel." scope="me"><div class="seg">${[
        ['light', 'Hell'],
        ['dark', 'Dunkel'],
      ].map(
        ([k, l]) =>
          html`<button key=${k} class=${S.theme === k ? 'on' : ''} onClick=${() => {
            A.setTheme(k);
            save({ themePreference: k });
          }}>${l}</button>`
      )}</div></${Row}>`,
        analysis: html`<${Row} n="Unsichere Werte zurückhalten" d="Werte unter der kalibrierten Schwelle landen im Eingang statt direkt in den Daten." scope="ws"><${Toggle} on=${cfg.fieldExtractionConfidenceGateEnabled !== false} set=${(v) => save({ fieldExtractionConfidenceGateEnabled: v })} label="Schwelle" /></${Row}>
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
        : null));
  const areaTitle = area === 'admin' ? 'Administration' : 'Einstellungen';
  if (area === 'admin' && !admin)
    return html`<${Fragment}><${Topbar} crumbs=${[{ t: areaTitle }]} /><div class="content"><div class="pad"><p class="muted">${admin === null ? 'Wird geladen …' : 'Nur für die Administration dieses Servers.'}</p></div></div></${Fragment}>`;
  // Sections of extensions and of the administration are known only once both have loaded.
  if (sub && !known)
    return loadedExts === null || admin === null || alias
      ? html`<${Fragment}><${Topbar} crumbs=${[{ t: areaTitle }]} /><div class="content"><div class="pad"><p class="muted">Wird geladen …</p></div></div></${Fragment}>`
      : html`<${NotFound} crumbs=${[{ t: areaTitle, href: BASE + area }, { t: 'Nicht gefunden' }]} back=${area} backLabel=${'Zu: ' + areaTitle} />`;
  const title = (CATS.find((c) => c[0] === cat) || CATS[0])[1];
  return html`<${Fragment}><${Topbar} crumbs=${[{ t: areaTitle }, { t: title }]} /><div class="content" style=${{ overflow: 'hidden' }}><div class="st">
    <nav aria-label=${areaTitle}>${CATS.map(([k, l, ic]) => html`<button key=${k} class=${cat === k ? 'on' : ''} onClick=${() => setCat(k)}><${Icon} n=${ic} s=${15} />${l}</button>`)}</nav>
    <div style=${{ overflow: 'auto' }}><div class="pad" style=${{ maxWidth: 820 }}><h1 style=${{ fontSize: 18, margin: '0 0 12px' }}>${title}</h1>${body}</div></div>
  </div></div></${Fragment}>`;
}
