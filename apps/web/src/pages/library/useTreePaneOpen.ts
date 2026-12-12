// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useState } from 'react';

const OPEN_KEY = 'docuvate.library.folderPane.open';

/** Whether the library folder pane is shown; remembered per browser. */
export function useTreePaneOpen(): [boolean, (open: boolean) => void] {
  const [open, setOpenState] = useState(() => {
    try {
      return window.localStorage.getItem(OPEN_KEY) !== '0';
    } catch {
      return true;
    }
  });
  return [
    open,
    (next: boolean) => {
      setOpenState(next);
      try {
        window.localStorage.setItem(OPEN_KEY, next ? '1' : '0');
      } catch {
        /* storage unavailable: keep the in-memory value */
      }
    },
  ];
}
