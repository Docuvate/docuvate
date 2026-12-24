// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Htm binding, Lucide icons, label swatch. */
import htm from 'htm';
import { icons as lucideIcons } from 'lucide';
import React from 'react';

export const html = htm.bind(React.createElement);

export const BASE = import.meta.env.BASE_URL;

/* ---------- icons (Lucide) ---------- */
const pascal = (n) => n.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());

function iconNodes(name) {
  const set = lucideIcons;
  return set[pascal(name)];
}

/** One Lucide symbol by its drawing. For components the website uses too: only what they import ships. */
export function Glyph({ nodes, s = 16, c }) {
  const kids = nodes
    ? (nodes[0] === 'svg' ? nodes[2] : nodes).map(([tag, attrs], i) =>
        React.createElement(tag, { key: i, ...attrs })
      )
    : [React.createElement('rect', { key: 0, x: 4, y: 4, width: 16, height: 16, rx: 3 })];
  return React.createElement(
    'svg',
    {
      width: s,
      height: s,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.9,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
      style: c ? { color: c } : undefined,
      className: 'ico-svg',
      focusable: 'false',
    },
    kids
  );
}

export const Icon = ({ n, ...rest }) =>
  React.createElement(Glyph, { nodes: iconNodes(n), ...rest });

export const Swatch = ({ c }) =>
  html`<span class="lbl-dot" style=${{ background: c || 'var(--dv-color-text-subtle)' }}></span>`;
