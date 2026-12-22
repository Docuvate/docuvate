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
  'shared.user-ocr-engine': 'OCR-Engine der Person',
  'shared.multilingual-e5-small-384': 'multilingual-e5-small (384)',
  'shared.e5-tfidf': 'E5 + TF-IDF',
  'shared.field-suggestions': 'Bestehende Vorschläge',
  'shared.table-engine': 'Bestehende Tabellenerkennung',
  'shared.image-analysis': 'Bestehende Bildanalyse',
  'shared.hybrid-search': 'Bestehende Hybridsuche',
};

export const implementationLabel = (id) => IMPLEMENTATION_LABEL[id] ?? id ?? '—';

export const presetRanker = (preset) => (preset === 'prism' ? 'prism.dual' : LEGACY_RANKER);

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
