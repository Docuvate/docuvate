// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Page-relative boxes {page, x, y, w, h}. */
const shared = (a, b) => {
  if (a.page !== b.page) return 0;
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
};

/** Shared area relative to the smaller box: 1 when one lies inside the other. */
export const overlap = (a, b) => shared(a, b) / Math.min(a.w * a.h, b.w * b.h) || 0;

/** Shared area relative to both boxes together: 1 only for the same place and size. */
export function sameBox(a, b) {
  const both = shared(a, b);
  return both / (a.w * a.h + b.w * b.h - both) || 0;
}
