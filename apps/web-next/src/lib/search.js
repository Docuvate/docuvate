// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** `t`: the lower-case query. Part of the name fits, or the start of one of its other words. */
export const fitsCommand = (t, name, words = '') =>
  name.toLowerCase().includes(t) ||
  (t.length >= 3 && words.split(' ').some((word) => word.startsWith(t)));

/** Names of the values read without a schema; the API knows them only by their key. */
const PLAIN_FIELDS = { date: 'Datum', amount: 'Betrag', vendor: 'Absender' };

export const hitLabel = (label) => PLAIN_FIELDS[label.toLowerCase()] ?? label;
