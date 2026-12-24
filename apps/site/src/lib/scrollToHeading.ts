// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { getDocsScrollOffsetPx } from './scrollOffset';

/** `pushState` tells nobody, so `setLocationHash` sends this event. */
export const HASH_CHANGE_EVENT = 'docuvate:hashchange';

export function scrollToHeading(id: string, behavior: ScrollBehavior = 'smooth'): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  const top = el.getBoundingClientRect().top + window.scrollY - getDocsScrollOffsetPx();
  window.scrollTo({ top: Math.max(0, top), behavior });
  return true;
}

export function setLocationHash(id: string): void {
  const hash = `#${encodeURIComponent(id).replace(/%20/g, '-')}`;
  if (window.location.hash === hash) return;
  window.history.pushState(null, '', `${window.location.pathname}${hash}`);
  window.dispatchEvent(new Event(HASH_CHANGE_EVENT));
}
