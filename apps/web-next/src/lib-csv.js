// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Client-side CSV download of what a list currently shows. */
const cell = (v) => {
  const raw = v == null ? '' : String(v);
  // A leading = + - @ would be run as a formula by spreadsheet programs.
  const s = /^[=+@\t\r]/.test(raw) || (/^-/.test(raw) && !/^-[\d.,]/.test(raw)) ? "'" + raw : raw;
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function downloadCsv(filename, header, rows) {
  const text = '﻿' + [header, ...rows].map((r) => r.map(cell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
