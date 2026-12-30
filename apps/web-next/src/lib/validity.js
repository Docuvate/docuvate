// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* How long an access key is valid, in the terms of the form. */
import { addDays } from './values.js';

export const SPANS = [
  ['1', '1 Tag'],
  ['7', '7 Tage'],
  ['30', '30 Tage'],
  ['90', '90 Tage'],
  ['180', '180 Tage'],
  ['365', '1 Jahr'],
  ['date', 'Bis zu einem Datum'],
  ['', 'Unbegrenzt'],
];

/** Last day of a choice as ISO date; '' for no end, null while there is no usable date. */
export function lastDay({ days, date }, today) {
  if (!days) return '';
  if (days !== 'date') return addDays(today, Number(days));
  return date && date > today ? date : null;
}

/** The end of that day where the person is, as the API takes it. */
export const endOf = (day) => new Date(`${day}T23:59:59.999`).toISOString();
