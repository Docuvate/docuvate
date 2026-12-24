// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { patchSidebarGroupToggleSrOnly } from './scalarDeDomPatch';

const ACCORDION_CLICK_ATTR = 'data-docuvate-accordion-click';

function sidebarGroupItem(toggle: HTMLElement): HTMLElement | null {
  const li = toggle.closest('nav.sidebar-pages li.sidebar-group-item');
  return li instanceof HTMLElement ? li : null;
}

function collapseOtherGroups(openLi: HTMLElement): void {
  const list = openLi.parentElement;
  if (!list) return;
  list.querySelectorAll(':scope > li.sidebar-group-item').forEach((sibling) => {
    if (sibling === openLi) return;
    const open = sibling.querySelector('button[aria-expanded="true"]');
    if (!(open instanceof HTMLElement)) return;
    if (open.hasAttribute(ACCORDION_CLICK_ATTR)) return;
    open.setAttribute(ACCORDION_CLICK_ATTR, '1');
    open.click();
    open.removeAttribute(ACCORDION_CLICK_ATTR);
  });
}

/** One expanded tag group in the Scalar sidebar. */
export function observeScalarSidebarAccordion(root: HTMLElement): () => void {
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const toggle = target.closest(
      'nav.sidebar-pages button[aria-expanded], nav.sidebar-pages .sidebar-heading button'
    );
    if (!(toggle instanceof HTMLElement)) return;
    const li = sidebarGroupItem(toggle);
    if (!li) return;

    const refreshLabels = () => patchSidebarGroupToggleSrOnly(root);
    window.setTimeout(() => {
      if (toggle.getAttribute('aria-expanded') !== 'true') {
        refreshLabels();
        return;
      }
      const top = li.getBoundingClientRect().top;
      collapseOtherGroups(li);
      // A longer group may have closed above; keep the opened one where it was clicked.
      window.requestAnimationFrame(() => {
        const list = li.closest('nav.sidebar-pages');
        if (list) list.scrollTop += li.getBoundingClientRect().top - top;
      });
      refreshLabels();
      window.setTimeout(refreshLabels, 50);
    }, 0);
  };

  root.addEventListener('click', onClick, true);
  return () => root.removeEventListener('click', onClick, true);
}
