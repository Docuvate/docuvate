// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { HASH_CHANGE_EVENT } from '../lib/scrollToHeading';

const EVENTS = ['hashchange', 'popstate', HASH_CHANGE_EVENT];

function subscribe(onChange: () => void): () => void {
  EVENTS.forEach((name) => window.addEventListener(name, onChange));
  return () => EVENTS.forEach((name) => window.removeEventListener(name, onChange));
}

function readHash(): string {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return '';
  }
}

/** The id in the address, also after `setLocationHash`, which the router does not see. */
export function useLocationHash(): string {
  useLocation(); // render again when the router itself changes the address
  return useSyncExternalStore(subscribe, readHash, () => '');
}
