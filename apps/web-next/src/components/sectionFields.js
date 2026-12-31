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

/**
 * Shows the change at once; the section only hears about it. `prop` is what the field calls its
 * value, `event` what it calls a change.
 */
function Own({ as: T, prop, event = 'set', ...p }) {
  const [value, setValue] = useState(p[prop]);
  return html`<${T}
    ...${p}
    ...${{
      [prop]: value,
      [event]: (v) => {
        setValue(v);
        p[event]?.(v);
      },
    }}
  />`;
}

/** `select`, `number`, `toggle` and `date` take props and return an element for `box`; `stop()` ends all. */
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
  const field = (as, prop, event) => (props) => {
    const node = document.createElement('span'),
      root = createRoot(node);
    node.style.display = 'contents';
    root.render(html`<${Own} as=${as} prop=${prop} event=${event} ...${props} />`);
    all.set(node, { root, placed: false });
    return node;
  };
  return {
    select: field(Select, 'value'),
    number: field(NumberField, 'value'),
    toggle: field(Switch, 'on'),
    // A date is heard about once it is complete, not while it is typed.
    date: field(DateField, 'value', 'commit'),
    stop() {
      watch.disconnect();
      [...all.keys()].forEach(end);
    },
  };
}
