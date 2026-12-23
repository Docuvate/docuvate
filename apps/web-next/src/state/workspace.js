// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Workspace lists filled from the API (live bindings). */

/* ---------- workspace (filled from the API by applyWorkspace) ---------- */
export let LABELS = [];

export let SCHEMAS = [];

export const SCHEMA_ICONS = [
  'receipt',
  'zap',
  'file-signature',
  'shield',
  'truck',
  'wallet',
  'wrench',
  'file-text',
  'landmark',
  'house',
  'gauge',
  'car',
  'heart-pulse',
  'package',
  'building-2',
  'hand-coins',
  'shopping-cart',
  'hammer',
  'calendar-clock',
  'briefcase',
  'flame',
  'receipt-euro',
];

/** Fills the lists after signing in. */
export function applyWorkspace(ws) {
  SCHEMAS = ws.schemas;
  LABELS = ws.tags.filter((t) => !t.isInbox).map((t) => t.name);
}

/* Other modules cannot assign imported bindings; these keep the workspace lists current. */
export function setSchemaGlobals(list) {
  SCHEMAS = list;
}

export function setLabelNames(names) {
  LABELS = names;
}
