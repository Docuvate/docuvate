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

const MIN = { w: 0.01, h: 0.006 };
const between = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** The part of an object that says where it is. */
export const boxOf = ({ x, y, w, h }) => ({ x, y, w, h });

/** Box after dragging it by (dx, dy): as a whole ('move') or at a corner ('nw', 'ne', 'sw', 'se').
 * It stays on the page and never collapses or turns inside out. */
export function dragBox(o, grab, dx, dy) {
  if (grab === 'move')
    return { ...boxOf(o), x: between(o.x + dx, 0, 1 - o.w), y: between(o.y + dy, 0, 1 - o.h) };
  const [minW, minH] = [Math.min(o.w, MIN.w), Math.min(o.h, MIN.h)];
  let [x0, y0, x1, y1] = [o.x, o.y, o.x + o.w, o.y + o.h];
  if (grab.includes('w')) x0 = between(x0 + dx, 0, x1 - minW);
  else x1 = between(x1 + dx, x0 + minW, 1);
  if (grab.includes('n')) y0 = between(y0 + dy, 0, y1 - minH);
  else y1 = between(y1 + dy, y0 + minH, 1);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Shared area relative to both boxes together: 1 only for the same place and size. */
export function sameBox(a, b) {
  const both = shared(a, b);
  return both / (a.w * a.h + b.w * b.h - both) || 0;
}
