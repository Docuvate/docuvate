// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Fields of the app for a section that draws plain elements (see extensions.js). */
import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import { html } from '../lib/html.js';
import { DateField } from './dateField.js';
import { Switch } from './kit.js';
import { NumberField } from './numberField.js';
import { Select } from './select.js';

/** Shows the change at once; the section only hears about it. `prop` is what the field calls its value. */
function Own({ as: T, prop, set, ...p }) {
  const [value, setValue] = useState(p[prop]);
  return html`<${T}
    ...${p}
    ...${{ [prop]: value }}
    set=${(v) => {
      setValue(v);
      set?.(v);
    }}
  />`;
}

/** `select(props)`, `number(props)`, `date(props)` and `toggle(props)` return an element for `box`; `stop()` ends all. */
export function sectionFields(box) {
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
  const field = (as, prop) => (props) => {
    const node = document.createElement('span'),
      root = createRoot(node);
    node.style.display = 'contents';
    root.render(html`<${Own} as=${as} prop=${prop} ...${props} />`);
    all.set(node, { root, placed: false });
    return node;
  };
  return {
    select: field(Select, 'value'),
    number: field(NumberField, 'value'),
    date: field(DateField, 'value'),
    toggle: field(Switch, 'on'),
    stop() {
      watch.disconnect();
      [...all.keys()].forEach(end);
    },
  };
}
