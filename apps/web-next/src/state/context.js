// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* React context shared by all screens. */
import { createContext, useContext } from 'react';

import { pct } from '../lib/format.js';

/* ---------- app context ---------- */
export const Ctx = createContext(null);

export const useApp = () => useContext(Ctx);

/* open work derived from documents: what needs a person */
export function openItems(docs) {
  const items = [];
  for (const d of docs) {
    if (d.state === 'failed')
      items.push({
        id: d.id + ':fail',
        doc: d,
        kind: 'error',
        title: 'Texterkennung erneut starten',
        detail: `${d.title} · ${d.note ?? 'Grund unbekannt'}`,
        icon: 'triangle-alert',
        tone: 'err',
      });
    if (d.dupOf)
      items.push({
        id: d.id + ':dup',
        doc: d,
        kind: 'duplicate',
        title: 'Mögliches Duplikat prüfen',
        detail: `${d.title} · sehr ähnlich wie „${d.dupTitle}“`,
        icon: 'copy',
        tone: 'warn',
      });
    if (!d.schema && d.state !== 'failed' && d.state !== 'queued' && d.state !== 'processing')
      items.push({
        id: d.id + ':cls',
        doc: d,
        kind: 'classify',
        title: 'Dokumenttyp bestimmen',
        detail: `${d.title} · ${d.note || 'kein Schema zugeordnet'}`,
        icon: 'shapes',
        tone: 'info',
      });
    for (const fl of d.fields || []) {
      if (d.dupOf) continue;
      if (fl.st === 'missing' && !fl.notPresent)
        items.push({
          id: d.id + ':' + fl.key,
          doc: d,
          field: fl,
          kind: 'missing',
          title: `${fl.label} fehlt`,
          detail: `${d.title} · Pflichtfeld laut Schema nicht gefunden`,
          icon: 'circle-dashed',
          tone: 'warn',
        });
      else if (fl.st === 'extracted' && fl.conf < 0.85)
        items.push({
          id: d.id + ':' + fl.key,
          doc: d,
          field: fl,
          kind: 'uncertain',
          title: `${fl.label} bestätigen`,
          detail: `${d.title} · ${fl.alt ? 'zwei Kandidaten' : 'Konfidenz ' + pct(fl.conf)}`,
          icon: 'circle-help',
          tone: 'acc',
        });
    }
  }
  return items;
}
