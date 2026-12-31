// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* What this server runs, for the people who operate it. */
import { Fragment, useEffect, useState } from 'react';

import { api } from '../../api/client.js';
import { loadVersions } from '../../extensions.js';
import { html } from '../../lib/html.js';
import { useApp } from '../../state/context.js';
import { Row } from './row.js';

export function ServerInfo({ extension }) {
  const { S } = useApp();
  const [versions, setVersions] = useState([]);
  const [hardware, setHardware] = useState(null);
  useEffect(() => {
    loadVersions({ api, user: S.user }, extension && Promise.resolve(extension)).then(setVersions);
    api('/settings/hardware')
      .then(setHardware)
      .catch(() => {});
  }, []);
  return html`<${Fragment}>
    ${versions.map(
      (v) =>
        html`<${Row} key=${v.label} n=${v.label} d="Installierte Version und ihr Git-Commit."><span class="num">${v.version}${v.revision ? html` · <span title=${v.revision}>${v.revision.slice(0, 7)}</span>` : null}</span></${Row}>`
    )}
    <${Row} n="Hardware" d="Docuvate rechnet lokal; eine GPU ist nicht nötig."><span>${hardware ? (hardware.gpuAvailable ? 'GPU verfügbar' : 'CPU') : '—'}</span></${Row}>
  </${Fragment}>`;
}
