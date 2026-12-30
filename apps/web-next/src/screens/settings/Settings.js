// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Settings and administration pages. */
import { Fragment, useEffect, useState } from 'react';

import { ExtSection } from '../../components/extSection.js';
import { api } from '../../api/client.js';
import { Topbar } from '../../components/shell.js';
import { NotFound } from '../../components/ui.js';
import { availableSections, loadEdition, loadWebExtension } from '../../extensions.js';
import { BASE, Icon, html } from '../../lib/html.js';
import { nav } from '../../lib/router.js';
import { useApp } from '../../state/context.js';
import { Account } from './account.js';
import { ADMIN_PAGES, AdminPage } from './adminPages.js';
import { ApiAccess } from './apiAccess.js';
import { General } from './general.js';

/** The running edition, small in the corner, for a question to the support. */
function EditionLine() {
  const { S } = useApp();
  const [edition, setEdition] = useState(null);
  useEffect(() => {
    loadEdition({ api, user: S.user }).then(setEdition);
  }, []);
  return (
    edition &&
    html`<p class="st-version" title=${edition.revision}>${edition.label} <span class="num">${edition.version}${edition.revision ? ' · ' + edition.revision.slice(0, 7) : ''}</span></p>`
  );
}

/* Addresses of the previous app that people may have bookmarked. */
/** On a phone the areas are one scrolling row: the open one comes into view. */
const showTab = (el) => el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

const WORKSPACE = 'Arbeitsbereich';

const SETTINGS_ALIAS = {
  'document-analysis': 'general',
  extraction: 'general',
  analysis: 'general',
  security: 'account',
  profile: 'account',
  'access-tokens': 'api',
};

export function Settings({ sub, area = 'settings' }) {
  const { S } = useApp();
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
    loadAdmin();
    loadWebExtension()
      .then((m) =>
        availableSections(m?.settingsSections ?? [], { api, user: S.user }).then(setExts)
      )
      .catch(() => setExts([]));
  }, []);
  const SETTINGS_CATS = [
    ['general', 'Allgemein', 'sliders-horizontal'],
    ['account', 'Konto und Sicherheit', 'user'],
    ['api', 'API und KI-Assistenten', 'plug-zap'],
    ...exts
      .filter((x) => x.scope !== 'admin')
      .map((x) => ['ext:' + x.id, x.label, x.icon || 'puzzle', WORKSPACE]),
  ];
  const ADMIN_CATS = admin
    ? [
        ...ADMIN_PAGES,
        ...exts
          .filter((x) => x.scope === 'admin')
          .map((x) => ['ext:' + x.id, x.label, x.icon || 'puzzle']),
      ]
    : [];
  const seg = (k) => k.replace(/^ext:/, '');
  const CATS = area === 'admin' ? ADMIN_CATS : SETTINGS_CATS;
  // Old links such as /settings/users lead to the administration area.
  useEffect(() => {
    if (
      area === 'settings' &&
      sub &&
      (sub === 'admin' ? ADMIN_CATS.length : ADMIN_CATS.some((c) => seg(c[0]) === sub))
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
  const body =
    {
      general: html`<${General} />`,
      account: html`<${Account} />`,
      api: html`<${ApiAccess} />`,
    }[cat] ??
    (cat.startsWith('ext:') && exts.find((x) => 'ext:' + x.id === cat)
      ? html`<${ExtSection} key=${cat} section=${exts.find((x) => 'ext:' + x.id === cat)} />`
      : ADMIN_PAGES.some(([id]) => id === cat)
        ? html`<${AdminPage} id=${cat} users=${admin} reload=${loadAdmin} />`
        : null);
  // What each person sets for themselves, then what is there for the whole workspace.
  const inWorkspace = CATS.filter((c) => c[3] === WORKSPACE);
  const GROUPS = inWorkspace.length
    ? [
        ['Nur für mich', CATS.filter((c) => c[3] !== WORKSPACE)],
        [WORKSPACE, inWorkspace],
      ]
    : [['', CATS]];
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
    <nav aria-label=${areaTitle}>${GROUPS.map(
      ([label, items]) =>
        html`<${Fragment} key=${label}>${label && html`<div class="section-t">${label}</div>`}${items.map(([k, l, ic]) => html`<button key=${k} class=${cat === k ? 'on' : ''} aria-current=${cat === k ? 'page' : undefined} ref=${cat === k ? showTab : null} onClick=${() => setCat(k)}><${Icon} n=${ic} s=${15} />${l}</button>`)}</${Fragment}>`
    )}</nav>
    <div class="st-main"><div style=${{ overflow: 'auto' }}><div class="pad" style=${{ maxWidth: 820 }}><h1 style=${{ fontSize: 'var(--dv-font-size-lg)', margin: '0 0 var(--dv-space-sm)' }}>${title}</h1>${body}</div></div>${area === 'settings' && html`<${EditionLine} />`}</div>
  </div></div></${Fragment}>`;
}
