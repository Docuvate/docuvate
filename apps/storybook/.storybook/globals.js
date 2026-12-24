// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useSyncExternalStore } from 'react';
import { GLOBALS_UPDATED } from 'storybook/internal/core-events';
import { addons } from 'storybook/preview-api';

const query = new URLSearchParams(location.search);

/** Shown on the website (/docs/design), which brings its own title, navigation, theme and language. */
export const embedded = query.get('embed') === '1' && window.parent !== window;

// Documentation pages without stories have no access to the toolbar's values, so they are kept here.
let current = {
  theme: 'light',
  locale: 'de',
  ...Object.fromEntries(
    (query.get('globals') ?? '')
      .split(';')
      .filter(Boolean)
      .map((pair) => pair.split(':'))
  ),
};
const listeners = new Set();
addons.ready().then((channel) =>
  channel.on(GLOBALS_UPDATED, ({ globals }) => {
    current = globals;
    listeners.forEach((listener) => listener());
  })
);
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The chosen theme and language. */
export const globals = () => current;
export const useGlobals = () => useSyncExternalStore(subscribe, globals);

/** Example texts in the chosen language: `const t = words(context); t('Speichern', 'Save')`. */
export const words =
  ({ globals }) =>
  (de, en) =>
    globals.locale === 'en' ? en : de;
