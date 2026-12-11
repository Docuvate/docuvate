// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useEffect } from 'react';

/**
 * Fold levels: 1 rare commands to icons, 2 all quiet commands to icons, 3 captions off,
 * 4 every label but the primary one off (and view controls into their menu).
 */
const MAX_COLLAPSE = 4;

/**
 * Word-style ribbon: when the band is too narrow for its groups, fold step by step instead of
 * wrapping. Measured, not guessed by breakpoints, so it holds for every tab and every language.
 */
export function useRibbonCollapse(band: HTMLElement | null): void {
  useEffect(() => {
    if (!band) return;
    let frame = 0;
    const fits = () => band.scrollWidth <= band.clientWidth + 1;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        let level = 0;
        band.dataset.collapse = '0';
        while (!fits() && level < MAX_COLLAPSE) {
          level += 1;
          band.dataset.collapse = String(level);
        }
      });
    };
    const resize = new ResizeObserver(measure);
    resize.observe(band);
    // Tabs swap the band's groups; content changes (a value, a count) can change its width.
    const mutations = new MutationObserver(measure);
    mutations.observe(band, { childList: true, subtree: true, characterData: true });
    measure();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
    };
  }, [band]);
}
