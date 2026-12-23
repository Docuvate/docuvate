// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useEffect, useRef, useState } from 'react';

/**
 * Files dragged from the desktop anywhere onto the window. Returns whether some hover over it right
 * now; `run` gets the dropped files. Without `run` the hook does nothing.
 */
export function useFileDrop(run) {
  const [over, setOver] = useState(false);
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    // Browsers offer a dragged picture of the page itself as a file, too.
    let own = false;
    const wanted = (e) => latest.current && !own && [...e.dataTransfer.types].includes('Files');
    const on = {
      dragstart: () => (own = true),
      dragend: () => (own = false),
      dragover(e) {
        if (!wanted(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        setOver(true);
      },
      dragleave: (e) => !e.relatedTarget && setOver(false),
      drop(e) {
        setOver(false);
        if (!wanted(e)) return;
        e.preventDefault();
        const files = [...e.dataTransfer.files];
        if (files.length) latest.current(files);
      },
    };
    for (const [type, fn] of Object.entries(on)) window.addEventListener(type, fn);
    return () => {
      for (const [type, fn] of Object.entries(on)) window.removeEventListener(type, fn);
    };
  }, []);
  return over;
}
