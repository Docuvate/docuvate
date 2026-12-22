// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Delayed document deletion with undo. */

/*
 * Deleting documents: they disappear at once and the API call follows after a short grace period,
 * so "Rückgängig" in the toast can restore them without a trash. Leaving the page sends what is
 * pending (keepalive), so nothing is half done.
 */
export const DELETE_GRACE_MS = 6000;

export const pendingDeletes = new Set();

export function deleteDocumentNow(id, keepalive = false) {
  return fetch(`/api/v1/documents/${id}`, {
    method: 'DELETE',
    credentials: 'include',
    keepalive,
  }).then((r) => {
    if (!r.ok && r.status !== 404) throw new Error(`HTTP ${r.status}`);
  });
}

window.addEventListener('pagehide', () => {
  for (const p of pendingDeletes) {
    clearTimeout(p.timer);
    p.ids.forEach((id) => {
      deleteDocumentNow(id, true).catch(() => {});
    });
  }
  pendingDeletes.clear();
});
