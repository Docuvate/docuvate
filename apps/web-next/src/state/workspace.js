// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Workspace lists filled from the API (live bindings). */

/* ---------- workspace (filled from the API by applyWorkspace) ---------- */
export let FOLDERS = [];

export let SMART = [];

export let LABELS = [];

export let DOCS = [];

export let SCHEMAS = [];

/* ---------- data views ---------- */
export let VIEWS = {};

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

const viewsOf = (list) =>
  Object.fromEntries(
    list
      .filter((x) => x.active)
      .map((x) => [
        x.id,
        { name: x.name, schema: x.id, icon: x.icon, cols: x.fields.map((f) => f.key) },
      ])
  );

/** Replaces the prototype's sample workspace with the user's data from the API. */
export function applyWorkspace(ws) {
  DOCS = ws.docs;
  SCHEMAS = ws.schemas;
  FOLDERS = ws.folders;
  LABELS = ws.labels;
  SMART = [];
  VIEWS = viewsOf(ws.schemas);
}

/* Other modules cannot assign imported bindings; these keep the workspace lists current. */
export function setSchemaGlobals(list) {
  SCHEMAS = list;
  VIEWS = viewsOf(list);
}

export function setLabelNames(names) {
  LABELS = names;
}
