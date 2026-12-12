// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { type MouseEvent, useEffect, useRef, useState } from 'react';

import { useResponsiveSidebarWidth } from '../dateisystem/useResponsiveSidebarWidth';

const WIDTH_KEY = 'docuvate.dateisystem.sidebarWidth';
const MIN = 220;
const MAX = 420;
const DEFAULT = 260;

function readWidth(): number {
  try {
    const parsed = Number(window.localStorage.getItem(WIDTH_KEY));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

const clamp = (value: number) => Math.min(MAX, Math.max(MIN, value));

/** Width of the library folder pane: drag or arrow keys, remembered per browser. */
export function useTreePaneWidth() {
  const [width, setWidth] = useState(readWidth);
  const drag = useRef<{ startX: number; startWidth: number } | null>(null);
  const responsiveWidth = useResponsiveSidebarWidth(width);

  useEffect(() => {
    try {
      window.localStorage.setItem(WIDTH_KEY, String(width));
    } catch {
      /* storage unavailable: keep the in-memory width */
    }
  }, [width]);

  useEffect(() => {
    function onMove(event: globalThis.MouseEvent) {
      if (!drag.current) return;
      setWidth(clamp(drag.current.startWidth + event.clientX - drag.current.startX));
    }
    function onUp() {
      drag.current = null;
    }
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  return {
    width: responsiveWidth,
    onResizeStart: (event: MouseEvent) => {
      drag.current = { startX: event.clientX, startWidth: width };
    },
    adjust: (delta: number) => {
      setWidth((current) => clamp(current + delta));
    },
  };
}
