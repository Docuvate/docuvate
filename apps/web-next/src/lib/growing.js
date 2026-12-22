// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Long lists draw their first rows and add more while the person scrolls. */
import { useEffect, useState } from 'react';

const STEP = 200;

/** Returns how many rows to draw and the scroll handler of the list's scroll container. */
export function useGrowing(total, resetKey) {
  const [shown, setShown] = useState(STEP);
  useEffect(() => setShown(STEP), [resetKey]);
  const onScroll = (e) => {
    const el = e.currentTarget;
    if (shown < total && el.scrollTop + el.clientHeight > el.scrollHeight - 800)
      setShown((n) => n + STEP);
  };
  return [shown, onScroll];
}
