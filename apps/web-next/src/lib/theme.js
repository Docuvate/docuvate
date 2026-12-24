// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Light and dark, also before anyone has signed in. */
import { useEffect, useState } from 'react';

import { usePersisted } from './store.js';

/** 'light', 'dark' or 'system'; the last one follows the device. */
export function useTheme() {
  const [theme, setTheme] = usePersisted('theme', 'system');
  const [deviceDark, setDeviceDark] = useState(
    () => matchMedia('(prefers-color-scheme: dark)').matches
  );
  useEffect(() => {
    const q = matchMedia('(prefers-color-scheme: dark)');
    const on = () => setDeviceDark(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  const dark = theme === 'system' ? deviceDark : theme === 'dark';
  useEffect(() => {
    const root = document.documentElement.dataset;
    root.docuvateTheme = dark ? 'dark' : 'light';
    // Extensions of the hosted edition still read this name.
    root.theme = root.docuvateTheme;
  }, [dark]);
  return { theme, dark, setTheme };
}
