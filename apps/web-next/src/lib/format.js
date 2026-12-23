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
