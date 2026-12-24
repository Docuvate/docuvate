// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useEffect, useState } from 'react';

import { Btn } from '../../components/kit.js';
import { api } from '../../api/client.js';
import { html } from '../../lib/html.js';

/** Proposed values of a ranker under review. Nothing is written until someone accepts one. */
export function MlSuggestions({ docId, docState, fieldLabel, toast, onShow, onAccepted }) {
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [globalLabels, setGlobalLabels] = useState({});
  const load = () =>
    api(`/documents/${docId}/ml-suggestions`)
      .then(setItems)
      .catch(() => setItems([]));
  useEffect(() => {
    setItems([]);
    load();
    return () => onShow(null);
  }, [docId, docState]);
  useEffect(() => {
    if (!items.length) return;
    api('/recognized-fields')
      .then((r) => setGlobalLabels(Object.fromEntries(r.items.map((f) => [f.key, f.label]))))
      .catch(() => {});
  }, [items.length > 0]);
  if (!items.length) return null;
  const decide = async (s, decision) => {
    setBusy(true);
    try {
      await api(`/documents/${docId}/ml-suggestions/${s.id}/${decision}`, { method: 'POST' });
      onShow(null);
      if (decision === 'accept') await onAccepted();
      toast(decision === 'accept' ? 'Vorschlag übernommen und bestätigt.' : 'Vorschlag verworfen.');
    } catch (e) {
      toast(`Nicht gespeichert: ${e.message}`);
    } finally {
      await load();
      setBusy(false);
    }
  };
  return html`<section aria-label="Vorschläge zur Prüfung">
    <div class="pane-h">Vorschläge zur Prüfung</div>
    ${items.map(
      (s) =>
        html`<div key=${s.id} style=${{ padding: 'var(--dv-space-xs) var(--dv-space-sm)', display: 'grid', gap: 'var(--dv-space-2xs)' }}>
          <div>
            <span class="muted">${globalLabels[s.fieldKey] ?? fieldLabel(s.fieldKey)}</span>${' '}<b class="num">${s.value}</b>
          </div>
          <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)', flexWrap: 'wrap', alignItems: 'center' }}>
            <${Btn} kind="sm ghost" onClick=${() => onShow(s)}>
              Fundstelle · Seite ${s.page}
            </${Btn}>
            <${Btn} kind="sm primary" disabled=${busy} onClick=${() => decide(s, 'accept')}>
              Übernehmen
            </${Btn}>
            <${Btn} kind="sm" disabled=${busy} onClick=${() => decide(s, 'reject')}>
              Verwerfen
            </${Btn}>
          </div>
        </div>`
    )}
  </section>`;
}
