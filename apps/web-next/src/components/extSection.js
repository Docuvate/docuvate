// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Places in the app where the optional extension script draws (see extensions.js). */
import { useEffect, useRef, useState } from 'react';

import { api } from '../api/client.js';
import { availableSections, loadWebExtension } from '../extensions.js';
import { errorText } from '../i18n.js';
import { html } from '../lib/html.js';
import { useApp } from '../state/context.js';
import { sectionFields } from './sectionFields.js';

/** One section. `about` says what it is about, for example `{ documentId }`; it is part of `ctx`. */
export function ExtSection({ section, about }) {
  const { S, A } = useApp();
  const box = useRef(null);
  useEffect(() => {
    if (!box.current) return undefined;
    const { stop, ...fields } = sectionFields(box.current);
    const cleanup = section.mount(box.current, {
      ...about,
      api,
      toast: A.toast,
      ask: A.ask,
      user: S.user,
      errorText,
      ...fields,
    });
    return () => {
      if (typeof cleanup === 'function') cleanup();
      stop();
    };
  }, [section]);
  return html`<div ref=${box}></div>`;
}

/** The sections an extension has for one place (`documentSections`, `schemaSections`). */
export function useExtSections(place) {
  const { S } = useApp();
  const [sections, setSections] = useState([]);
  useEffect(() => {
    let alive = true;
    loadWebExtension()
      .then((m) => availableSections(m?.[place] ?? [], { api, user: S.user }))
      .then((found) => alive && setSections(found))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [place]);
  return sections;
}
