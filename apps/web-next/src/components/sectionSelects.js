// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* The dropdown for a section that draws plain elements (see extensions.js). */
import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import { html } from '../lib/html.js';
import { Select } from './select.js';

/** Shows the choice at once; the section only hears about it. */
function Own({ value: first, set, ...p }) {
  const [value, setValue] = useState(first);
  return html`<${Select}
    ...${p}
    value=${value}
    set=${(v) => {
      setValue(v);
      set?.(v);
    }}
  />`;
}

/** `select(props)` returns an element for `box`; `stop()` ends all of them. */
export function sectionSelects(box) {
  const all = new Map();
  const end = (node) => {
    all.get(node).root.unmount();
    all.delete(node);
  };
  // A section that draws itself anew throws its elements away; an open list must go with them.
  const watch = new MutationObserver(() => {
    for (const [node, x] of all)
      if (node.isConnected) x.placed = true;
      else if (x.placed) end(node);
  });
  watch.observe(box, { childList: true, subtree: true });
  return {
    select(props) {
      const node = document.createElement('span'),
        root = createRoot(node);
      node.style.display = 'contents';
      root.render(html`<${Own} ...${props} />`);
      all.set(node, { root, placed: false });
      return node;
    },
    stop() {
      watch.disconnect();
      [...all.keys()].forEach(end);
    },
  };
}
