// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Pure view logic of the ML pipeline page. */

export const RANKER_SLOT = 'schema-field-ranker';
export const LEGACY_RANKER = 'legacy.schema-fields';

export const SLOT_LABEL = {
  'schema-field-ranker': 'Schemafeld-Zuordnung',
  'text-extraction': 'Texterkennung',
  'text-embedding': 'Einbettungen',
  'label-suggestion': 'Label-Vorschläge',
  'generic-field-suggestion': 'Freie Feldvorschläge',
  'table-detection': 'Tabellen',
  'image-analysis': 'Bilder',
  search: 'Suche',
};

const IMPLEMENTATION_LABEL = {
  'legacy.schema-fields': 'Bisherige Zuordnung (Legacy)',
  'prism.direct': 'Prism, direkter Pfad',
  'prism.relation': 'Prism, Relationspfad',
  'prism.dual': 'Prism, beide Pfade',
  'prism.fusion': 'Prism, Fusion',
  'shared.user-ocr-engine': 'OCR-Engine der Person',
  'shared.multilingual-e5-small-384': 'multilingual-e5-small (384)',
  'shared.e5-tfidf': 'E5 + TF-IDF',
  'shared.field-suggestions': 'Bestehende Vorschläge',
  'shared.table-engine': 'Bestehende Tabellenerkennung',
  'shared.image-analysis': 'Bestehende Bildanalyse',
  'shared.hybrid-search': 'Bestehende Hybridsuche',
};

export const implementationLabel = (id) => IMPLEMENTATION_LABEL[id] ?? id ?? '—';

export const presetRanker = (preset) => (preset === 'prism' ? 'prism.fusion' : LEGACY_RANKER);

/** Request body of a new draft. A choice equal to the preset is not sent as an override. */
export function profileRequest({ preset, ranker, artifactId, note }) {
  const body = { preset };
  if (note.trim()) body.note = note.trim();
  const needsArtifact = ranker !== LEGACY_RANKER;
  if (ranker !== presetRanker(preset)) {
    body.overrides = [
      { slotId: RANKER_SLOT, implementationId: ranker, ...(needsArtifact ? { artifactId } : {}) },
    ];
  } else if (needsArtifact) {
    body.artifactId = artifactId;
  }
  return body;
}

export function profileSummary(profile) {
  const ranker = profile.bindings.find((b) => b.slotId === RANKER_SLOT);
  const preset = profile.preset === 'prism' ? 'Prism' : 'Legacy';
  return `${preset} · ${implementationLabel(ranker?.implementationId)}${ranker?.isOverride ? ' (abweichend)' : ''}${ranker?.artifactId ? ` · ${ranker.artifactId}` : ''}`;
}

const REASONS = [
  [/^Test fixture artifacts/, 'Test-Artefakte können nie freigegeben werden.'],
  [/^Commercial use/, 'Die kommerzielle Nutzung des Artefakts ist nicht belegt.'],
  [/^The artifact is not approved/, 'Das Artefakt ist nicht für den Betrieb freigegeben.'],
  [/^The artifact has no acceptance/, 'Dem Artefakt fehlt eine kalibrierte Annahmeschwelle.'],
  [/^The artifact cannot be inspected/, 'Das Artefakt kann nicht geprüft werden.'],
  [/^The worker catalog is not reachable/, 'Der Worker ist nicht erreichbar.'],
  [/another embedding space/, 'Der Worker verwendet inzwischen andere Einbettungen.'],
  [/missing or has changed/, 'Das Artefakt fehlt oder wurde verändert.'],
  [/experimental/i, 'Dafür muss „Experimentelle Forschungsmodelle“ eingeschaltet sein.'],
];

/** German text for the known reasons of the API; unknown ones stay as they are. */
export const reasonText = (text) =>
  String(text)
    .split('; ')
    .map((part) => REASONS.find(([re]) => re.test(part))?.[1] ?? part)
    .join(' ');

const rankerOf = (profile) => profile?.bindings.find((b) => b.slotId === RANKER_SLOT);
const sameModel = (model, binding) =>
  binding?.implementationId === model.implementationId &&
  (binding.artifactId ?? null) === (model.artifactId ?? null) &&
  (binding.artifactDigest ?? null) === (model.artifactDigest ?? null);

/** Why a saved revision may not be activated; a model that is gone may not either. */
export function blockersOf(state, profile) {
  const model = state.rankerModels.find((m) => sameModel(m, rankerOf(profile)));
  return model ? model.releaseBlockers : ['The artifact cannot be inspected'];
}

/** Request body for the profile of one model from the list. */
export const modelRequest = (model) =>
  profileRequest({
    preset: model.implementationId === LEGACY_RANKER ? 'legacy' : 'prism',
    ranker: model.implementationId,
    artifactId: model.artifactId,
    note: '',
  });

/**
 * The short list of the page: Legacy, one Prism per artifact, and whatever variant is in use.
 * `can` names the one thing that makes sense for a row, or null.
 */
export function modelRows(state) {
  const active = rankerOf(state.profiles.find((p) => p.revision === state.activeRevision));
  const candidate =
    state.candidateRevision === null
      ? undefined
      : rankerOf(state.profiles.find((p) => p.revision === state.candidateRevision));
  const listed = state.rankerModels.filter(
    (m) =>
      m.implementationId === LEGACY_RANKER ||
      m.implementationId === presetRanker('prism') ||
      sameModel(m, active) ||
      sameModel(m, candidate)
  );
  // In use, but not offered by the worker right now: still shown, so the page never hides it.
  if (active && !listed.some((m) => sameModel(m, active)))
    listed.push({ ...active, releaseBlockers: ['The artifact cannot be inspected'] });
  const several = new Set(listed.map((m) => m.artifactId).filter(Boolean)).size > 1;
  return listed.map((model) => {
    const builtIn = model.implementationId === LEGACY_RANKER;
    const isActive = sameModel(model, active);
    const trying = !isActive && sameModel(model, candidate);
    const released = model.releaseBlockers.length === 0;
    const variant =
      builtIn || model.implementationId === presetRanker('prism')
        ? ''
        : ` (${implementationLabel(model.implementationId).replace('Prism, ', '')})`;
    return {
      id: `${model.implementationId}@${model.artifactId ?? ''}`,
      model,
      name: builtIn ? 'Legacy' : `Prism${variant}${several ? ` · ${model.artifactId}` : ''}`,
      active: isActive,
      trying,
      text: builtIn
        ? 'Das bewährte Modell.'
        : trying
          ? 'Schlägt bei neuen Dokumenten in Ihrem Arbeitsbereich Werte vor. Sie entscheiden im Dokument, Legacy bleibt aktiv.'
          : released
            ? 'Freigegeben und bereit.'
            : 'Neu und noch nicht freigegeben. Zum Ausprobieren: Es schlägt Werte nur vor, Sie entscheiden.',
      can: isActive ? null : released ? 'activate' : 'try',
      revision: builtIn
        ? 0
        : state.profiles.find((p) => p.revision > 0 && sameModel(model, rankerOf(p)))?.revision,
    };
  });
}
