// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Administration "ML-Pipeline": framework presets, revisions, trial runs (ADR 025). */
import { Fragment, useEffect, useState } from 'react';

import { api } from '../../api/client.js';
import { html } from '../../lib/html.js';
import {
  LEGACY_RANKER,
  presetRanker,
  blockersOf,
  modelRequest,
  modelRows,
  profileRequest,
  RANKER_SLOT,
  reasonText,
  SLOT_LABEL,
  implementationLabel,
  profileSummary,
} from '../../lib/ml-pipeline-model.js';

const BASE_PATH = '/settings/ml-pipeline';
const MODE_LABEL = { off: 'aus', shadow: 'Schattenlauf', review: 'Review-Vorschläge' };
const STAGE_LABEL = {
  active: 'produktiv',
  shadow: 'Schattenlauf',
  review: 'Review',
  fallback: 'Rückfall auf Legacy',
};

const Reasons = ({ items, tone }) =>
  items.map(
    (r) =>
      html`<div key=${r} class="reason">
        <span style=${{ color: tone }}>${reasonText(r)}</span>
      </div>`
  );

export function MlPipelineAdmin({ toast }) {
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    api(BASE_PATH)
      .then((s) => {
        setState(s);
        setError(null);
      })
      .catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  if (error && !state) return html`<p class="muted" role="alert">${error}</p>`;
  if (!state) return html`<p class="muted">Wird geladen …</p>`;

  const run = async (fn, done) => {
    setBusy(true);
    try {
      await fn();
      if (done) toast(done);
    } catch (e) {
      toast(
        e.status === 409
          ? 'Inzwischen von jemand anderem geändert. Der Stand wurde neu geladen.'
          : reasonText(e.message)
      );
    } finally {
      await load();
      setBusy(false);
    }
  };
  const put = (path, body) =>
    api(`${BASE_PATH}/${path}`, {
      method: 'PUT',
      body: { ...body, expectedStateVersion: state.stateVersion },
    });
  /** Saved revision of exactly this model; created on first use. */
  const revisionOf = async (row) =>
    row.revision ??
    (await api(`${BASE_PATH}/profiles`, { method: 'POST', body: modelRequest(row.model) }))
      .revision;
  const activate = (row) =>
    run(
      async () => put('active', { revision: await revisionOf(row) }),
      `${row.name} ist jetzt aktiv. Es gilt für neue Dokumente.`
    );
  const tryOut = (row) =>
    run(
      async () =>
        put('candidate', {
          revision: await revisionOf(row),
          mode: 'review',
          enableInOwnWorkspace: true,
        }),
      `${row.name} macht jetzt Vorschläge bei neuen Dokumenten.`
    );
  const stop = () => run(() => put('candidate', { mode: 'off' }), 'Ausprobieren beendet.');

  return html`<${Fragment}>
    <p class="muted" style=${{ marginTop: 0 }}>Dieses Modell liest die Werte für die Felder Ihrer Schemas aus neuen Dokumenten. Bestätigte Werte ändert ein Wechsel nie.</p>
    ${state.catalogAvailable ? null : html`<div class="reason" role="alert"><span>Der Worker ist gerade nicht erreichbar. Weitere Modelle erscheinen, sobald er antwortet.</span></div>`}
    <section class="panel" aria-label="Modelle">
      ${modelRows(state).map(
        (row) =>
          html`<div
            key=${row.id}
            data-model=${row.id}
            style=${{ display: 'flex', gap: 'var(--dv-space-sm)', alignItems: 'center', flexWrap: 'wrap', padding: 'var(--dv-space-sm) var(--dv-space-sm)', borderTop: 'var(--dv-border-width-hairline) solid var(--dv-color-border-subtle)' }}
          >
            <div style=${{ flex: '1 1 260px' }}>
              <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)', alignItems: 'center', flexWrap: 'wrap' }}>
                <b>${row.name}</b
                >${row.active ? html`<span class="badge b-ok">aktiv</span>` : null}${row.trying ? html`<span class="badge b-info">wird ausprobiert</span>` : null}
              </div>
              <div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)', marginTop: 'var(--dv-space-2xs)' }}>${row.text}</div>
            </div>
            ${
              row.trying
                ? html`<button class="btn" disabled=${busy} onClick=${stop}>Beenden</button>`
                : row.can === 'activate'
                  ? html`<button
                      class="btn primary"
                      disabled=${busy}
                      onClick=${() => activate(row)}
                    >
                      Aktivieren
                    </button>`
                  : row.can === 'try'
                    ? html`<button class="btn" disabled=${busy} onClick=${() => tryOut(row)}>
                        Ausprobieren
                      </button>`
                    : null
            }
          </div>`
      )}
    </section>
    <details style=${{ marginTop: 'var(--dv-space-md)' }}><summary class="muted" style=${{ cursor: 'pointer' }}>Erweitert: Varianten, Revisionen und Messwerte</summary>
      <${Advanced} state=${state} busy=${busy} run=${run} toast=${toast} />
    </details>
  </${Fragment}>`;
}

/** Everything a developer needs and nobody else: variants, drafts, revisions, shadow runs. */
function Advanced({ state, busy, run, toast }) {
  const [preset, setPreset] = useState('prism');
  const [ranker, setRanker] = useState('');
  const [artifactId, setArtifactId] = useState('');
  const [note, setNote] = useState('');
  const [checks, setChecks] = useState({});

  const slot = state.slots.find((s) => s.slotId === RANKER_SLOT);
  const wanted = ranker || presetRanker(preset);
  const impl = slot?.implementations.find((i) => i.implementationId === wanted);
  const artifacts = impl?.artifacts ?? [];
  const chosenArtifact = artifacts.some((a) => a.artifactId === artifactId)
    ? artifactId
    : (artifacts[0]?.artifactId ?? '');
  const active = state.profiles.find((p) => p.revision === state.activeRevision);

  const save = () =>
    run(async () => {
      const result = await api(`${BASE_PATH}/profiles`, {
        method: 'POST',
        body: profileRequest({ preset, ranker: wanted, artifactId: chosenArtifact, note }),
      });
      setChecks((c) => ({ ...c, [result.revision]: result }));
      setNote('');
      toast(`Entwurf ${result.revision} gespeichert. Produktiv ändert sich dadurch nichts.`);
    });
  const validate = (revision) =>
    run(async () => {
      const result = await api(`${BASE_PATH}/profiles/${revision}/validate`, { method: 'POST' });
      setChecks((c) => ({ ...c, [revision]: result }));
    });
  const candidate = (revision, mode) =>
    run(
      () =>
        api(`${BASE_PATH}/candidate`, {
          method: 'PUT',
          body: {
            revision,
            mode,
            enableInOwnWorkspace: true,
            expectedStateVersion: state.stateVersion,
          },
        }),
      mode === 'off' ? 'Probelauf beendet.' : `Revision ${revision}: ${MODE_LABEL[mode]} läuft.`
    );
  const activate = (revision) =>
    run(
      () =>
        api(`${BASE_PATH}/active`, {
          method: 'PUT',
          body: { revision, expectedStateVersion: state.stateVersion },
        }),
      revision === 0
        ? 'Legacy ist wieder produktiv.'
        : `Revision ${revision} ist produktiv. Bereits eingereihte Dokumente behalten ihren Stand.`
    );

  return html`<${Fragment}>
    ${state.brokenArtifacts.map((b) => html`<div key=${b.artifactId} class="reason"><span>Artefakt ${b.artifactId} ist unbrauchbar: ${b.reason}</span></div>`)}

    <section class="panel" aria-label="Produktiv" style=${{ marginTop: 'var(--dv-space-sm)' }}>
      <div class="panel-h">Produktiv: Revision ${state.activeRevision} (${active?.preset === 'prism' ? 'Prism' : 'Legacy'})
        <span class="r">${state.activeRevision === 0 ? null : html`<button class="btn sm" disabled=${busy} onClick=${() => activate(0)}>Auf Legacy zurücksetzen</button>`}</span></div>
      <table class="gal-fields" style=${{ margin: 'var(--dv-space-2xs) var(--dv-space-sm) var(--dv-space-xs)', width: 'calc(100% - 24px)', tableLayout: 'fixed' }}><thead><tr><th>Komponente</th><th>Implementierung</th></tr></thead><tbody>
        ${state.slots.map((s) => {
          const bound = active?.bindings.find((b) => b.slotId === s.slotId);
          return html`<tr key=${s.slotId}>
            <td>${SLOT_LABEL[s.slotId] ?? s.slotId}</td>
            <td>
              ${implementationLabel(bound?.implementationId)}${bound?.artifactId ? html`<span class="muted"> · ${bound.artifactId} (${bound.artifactDigest.slice(0, 8)})</span>` : null}
              ${s.locked ? html`<span class="badge b-neutral" style=${{ marginLeft: 'var(--dv-space-xs)' }} title="Es gibt nur diese Implementierung.">fest</span>` : html`<span class="badge b-ok" style=${{ marginLeft: 'var(--dv-space-xs)' }}>wählbar</span>`}
            </td>
          </tr>`;
        })}
      </tbody></table>
    </section>

    <section class="panel" aria-label="Neuer Entwurf" style=${{ marginTop: 'var(--dv-space-sm)' }}>
      <div class="panel-h">Neuer Entwurf</div>
      <div style=${{ padding: 'var(--dv-space-sm)', display: 'grid', gap: 'var(--dv-space-xs)' }}>
        <div class="form-row"><label>Framework</label><div class="seg" role="group" aria-label="Framework">${[
          ['legacy', 'Legacy'],
          ['prism', 'Prism'],
        ].map(
          ([k, l]) =>
            html`<button
              key=${k}
              type="button"
              class=${preset === k ? 'on' : ''}
              aria-pressed=${preset === k}
              onClick=${() => {
                setPreset(k);
                setRanker('');
              }}
            >
              ${l}
            </button>`
        )}</div></div>
        <div class="form-row"><label for="ml-ranker">${SLOT_LABEL[RANKER_SLOT]}</label><select id="ml-ranker" class="input" value=${ranker} onChange=${(e) => setRanker(e.target.value)}>
          <option value="">Vorgabe des Frameworks: ${implementationLabel(presetRanker(preset))}</option>
          ${(slot?.implementations ?? []).filter((i) => i.implementationId !== presetRanker(preset)).map((i) => html`<option key=${i.implementationId} value=${i.implementationId}>Abweichend: ${implementationLabel(i.implementationId)}</option>`)}
        </select></div>
        ${
          wanted === LEGACY_RANKER
            ? null
            : html`<div class="form-row">
                <label for="ml-artifact">Modell-Artefakt</label
                ><select
                  id="ml-artifact"
                  class="input"
                  value=${chosenArtifact}
                  disabled=${!artifacts.length}
                  onChange=${(e) => setArtifactId(e.target.value)}
                >
                  ${artifacts.length ? artifacts.map((a) => html`<option key=${a.artifactId} value=${a.artifactId}>${a.artifactId} · ${a.fixture ? 'Testfixture' : a.releaseStatus === 'approved' ? 'freigegeben' : 'nicht freigegeben'}</option>`) : html`<option value="">Kein passendes Artefakt installiert</option>`}
                </select>
              </div>`
        }
        <div class="form-row"><label for="ml-note">Notiz</label><input id="ml-note" class="input" maxLength="200" value=${note} onInput=${(e) => setNote(e.target.value)} /></div>
        <div><button class="btn primary" disabled=${busy || (wanted !== LEGACY_RANKER && !chosenArtifact)} onClick=${save}>Entwurf speichern und prüfen</button></div>
      </div>
    </section>

    <section class="panel" aria-label="Revisionen" style=${{ marginTop: 'var(--dv-space-sm)' }}>
      <div class="panel-h">Revisionen<span class="r muted">Probelauf: ${state.candidateRevision ? `Revision ${state.candidateRevision} (${MODE_LABEL[state.candidateMode]})` : 'aus'}${state.candidateRevision ? html` <button class="btn sm ghost" disabled=${busy} onClick=${() => candidate(null, 'off')}>Beenden</button>` : null}</span></div>
      ${state.profiles.map((p) => {
        const check = checks[p.revision];
        const isActive = p.revision === state.activeRevision;
        const prism =
          p.bindings.find((b) => b.slotId === RANKER_SLOT)?.implementationId !== LEGACY_RANKER;
        return html`<div
          key=${p.revision}
          data-revision=${p.revision}
          style=${{ padding: 'var(--dv-space-xs) var(--dv-space-sm)', borderTop: 'var(--dv-border-width-hairline) solid var(--dv-color-border-subtle)', display: 'grid', gap: 'var(--dv-space-xs)' }}
        >
          <div style=${{ display: 'flex', gap: 'var(--dv-space-xs)', alignItems: 'center', flexWrap: 'wrap' }}>
            <b class="num">Revision ${p.revision}</b><span>${profileSummary(p)}</span>
            ${isActive ? html`<span class="badge b-ok">produktiv</span>` : null}${p.revision === state.candidateRevision ? html`<span class="badge b-warn">${MODE_LABEL[state.candidateMode]}</span>` : null}
            ${p.note ? html`<span class="muted">${p.note}</span>` : null}
            <span style=${{ marginLeft: 'auto', display: 'flex', gap: 'var(--dv-space-xs)', flexWrap: 'wrap' }}>
              <button class="btn sm ghost" disabled=${busy} onClick=${() => validate(p.revision)}>
                Prüfen
              </button>
              ${prism && !isActive ? html`<button class="btn sm" disabled=${busy} onClick=${() => candidate(p.revision, 'shadow')}>Schattenlauf</button><button class="btn sm" disabled=${busy} onClick=${() => candidate(p.revision, 'review')}>Review</button>` : null}
              ${isActive || blockersOf(state, p).length ? null : html`<button class="btn sm" disabled=${busy} onClick=${() => activate(p.revision)}>Aktivieren</button>`}
            </span>
          </div>
          ${
            check
              ? html`<div aria-live="polite">
                  ${
                    check.errors.length || check.releaseBlockers.length
                      ? html`<${Reasons} items=${check.errors} tone="var(--dv-color-error-text)" />${
                            check.releaseBlockers.length
                              ? html`<div class="muted" style=${{ fontSize: 'var(--dv-font-size-xs)' }}>
                                    Vor einer Aktivierung offen:
                                  </div>
                                  <${Reasons} items=${check.releaseBlockers} />`
                              : null
                          }`
                      : html`<span class="badge b-ok">Prüfung bestanden</span>`
                  }
                </div>`
              : null
          }
        </div>`;
      })}
    </section>

    ${
      state.runs.length
        ? html`<section class="panel" aria-label="Läufe" style=${{ marginTop: 'var(--dv-space-sm)' }}>
            <div class="panel-h">Läufe (nur Zählwerte, keine Dokumentinhalte)</div>
            <table
              class="gal-fields"
              style=${{ margin: 'var(--dv-space-2xs) var(--dv-space-sm) var(--dv-space-xs)', width: 'calc(100% - 24px)', tableLayout: 'fixed' }}
            >
              <thead>
                <tr>
                  <th>Revision</th>
                  <th>Art</th>
                  <th>Läufe</th>
                  <th>Felder</th>
                  <th>Angenommen</th>
                  <th>Zur Prüfung</th>
                  <th>Ø ms</th>
                </tr>
              </thead>
              <tbody>
                ${state.runs.map(
                  (r) =>
                    html`<tr key=${r.revision + r.stage}>
                      <td class="num">${r.revision}</td>
                      <td>${STAGE_LABEL[r.stage] ?? r.stage}</td>
                      <td class="num">${r.runs}</td>
                      <td class="num">${r.fields}</td>
                      <td class="num">${r.accepted}</td>
                      <td class="num">${r.review}</td>
                      <td class="num">${Math.round(r.avgDurationMs)}</td>
                    </tr>`
                )}
              </tbody>
            </table>
          </section>`
        : null
    }
  </${Fragment}>`;
}
