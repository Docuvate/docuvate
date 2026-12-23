// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* German number and date formatting. */

/* ---------- formatting ---------- */
export const fmtNum = (v, d = 0) =>
  v == null
    ? '—'
    : new Intl.NumberFormat('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d }).format(
        v
      );

export const fmtDate = (s) => {
  if (!s) return '—';
  const [y, m, d] = s.split('-');
  return `${d}.${m}.${y}`;
};

export const pct = (v) => `${Math.round(v * 100)} %`;

export const uid = () => Math.random().toString(36).slice(2, 9);

/** Difference to UTC on a given day, summer time included: "UTC+1", "UTC+5:30". */
export function utcOffset(timeZone, at = new Date()) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone,
    timeZoneName: 'shortOffset',
  }).formatToParts(at);
  const name = parts.find((p) => p.type === 'timeZoneName').value.replace('GMT', 'UTC');
  return name === 'UTC' ? 'UTC+0' : name;
}
