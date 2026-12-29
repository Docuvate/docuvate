// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Names and colours of the object kinds in the editor. */
export const TYPE_COLOR = {
  field: 'var(--dv-color-object-field)',
  table: 'var(--dv-color-object-table)',
  image: 'var(--dv-color-object-image)',
  heading: 'var(--dv-color-object-heading)',
  text: 'var(--dv-color-object-text)',
};

export const TYPE_NAME = {
  field: 'Feld',
  table: 'Tabelle',
  image: 'Bild',
  heading: 'Überschrift',
  text: 'Textblock',
};

/** The step of the analysis a document is at, as an index of `STAGES`. */
export function stageOf({ state, stage }) {
  if (state === 'processing') return stage ?? 2;
  return { queued: -1, uploaded: -1, failed: 1, partial: 3 }[state] ?? 6;
}
