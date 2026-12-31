// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Popup beside a field (calendar, list): finds its place, follows the field and closes outside it. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { html } from '../lib/html.js';

const GAP = 8;

/**
 * `anchor` is a ref to the field, `close` runs when the popup should go away. `align`: the edge both
 * share. With `scrolls` the popup is at least as wide as the field and shrinks to the room beside it;
 * otherwise it may cover the field on a very low screen.
 */
export function Popover({
  anchor,
  close,
  align = 'left',
  scrolls,
  class: cls = '',
  children,
  ...p
}) {
  const pop = useRef(null),
    size = useRef(null),
    latest = useRef(close);
  // Placed before the first paint, so nobody sees it in the corner.
  const [place, setPlace] = useState({ left: 0, top: 0 });
  latest.current = close;
  // Part of a page can have its own theme, such as the dark band of the website.
  const theme = anchor.current?.closest('[data-docuvate-theme]')?.dataset.docuvateTheme;
  useLayoutEffect(() => {
    const put = (e) => {
      if (e?.type === 'scroll' && pop.current.contains(e.target)) return;
      if (!anchor.current) return latest.current();
      const r = anchor.current.getBoundingClientRect(),
        own = pop.current.getBoundingClientRect();
      size.current ??= {
        w: Math.ceil(scrolls ? Math.max(own.width, r.width) : own.width),
        h: Math.ceil(own.height),
      };
      const { w, h } = size.current;
      const under = innerHeight - r.bottom - GAP / 2 - GAP,
        over = r.top - GAP / 2 - GAP;
      const below = h <= under || under >= over;
      const room = below ? under : over;
      const edge = Math.max(
        GAP,
        Math.min(
          (below ? r.bottom : innerHeight - r.top) + GAP / 2,
          scrolls ? Infinity : innerHeight - h - GAP
        )
      );
      setPlace({
        left: Math.max(
          GAP,
          Math.min(align === 'left' ? r.left : r.right - w, innerWidth - w - GAP)
        ),
        [below ? 'top' : 'bottom']: edge,
        ...(scrolls
          ? { width: Math.min(w, innerWidth - 2 * GAP), maxHeight: Math.min(h, room) }
          : {}),
      });
    };
    put();
    addEventListener('scroll', put, true);
    addEventListener('resize', put);
    return () => {
      removeEventListener('scroll', put, true);
      removeEventListener('resize', put);
    };
  }, []);
  useEffect(() => {
    const out = (e) => {
      const inside = (x) => x?.contains(e.target);
      // A popup opened from this one comes later in the page and belongs to it.
      const nested = [...document.querySelectorAll('.pop')].some(
        (x) =>
          inside(x) && pop.current.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING
      );
      if (!inside(pop.current) && !inside(anchor.current) && !nested) latest.current();
    };
    const away = () => latest.current();
    addEventListener('pointerdown', out, true);
    addEventListener('docuvate:navigate', away);
    return () => {
      removeEventListener('pointerdown', out, true);
      removeEventListener('docuvate:navigate', away);
    };
  }, []);
  return createPortal(
    html`<div
      ...${p}
      ref=${pop}
      data-docuvate-theme=${theme}
      class=${'pop ui ' + cls}
      style=${place}
      onClick=${(e) => e.stopPropagation()}
    >
      ${children}
    </div>`,
    // Whatever is outside an open modal dialog lies behind it and does not react.
    anchor.current?.closest('dialog') ?? document.body
  );
}
