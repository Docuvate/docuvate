// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Per-viewer preferences in localStorage. */
import { useEffect, useState } from 'react';

/* ---------- persistence (per viewer, optional) ---------- */
const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem('dvx.' + k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('dvx.' + k, JSON.stringify(v));
    } catch {}
  },
};

export function usePersisted(key, initial) {
  const [v, setV] = useState(() => store.get(key, initial));
  useEffect(() => {
    store.set(key, v);
  }, [key, v]);
  return [v, setV];
}
