// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/*
 * Uncaught errors go to the Docuvate API (same origin), which counts them and forwards them to error
 * tracking when the server has it configured. Only message, stack and page path are sent: no document
 * content, no form values, no query strings. At most five distinct errors per page load.
 */
const MAX_REPORTS = 5;
const seen = new Set();

function isOwnScript(source) {
  return !source || source.startsWith(location.origin);
}

function send(message, stack) {
  const text = String(message || 'Unknown error').slice(0, 500);
  // Browser noise that does not indicate a defect.
  if (/ResizeObserver loop|Script error\.?$|Load failed|NetworkError|Failed to fetch/i.test(text)) return;
  if (seen.has(text) || seen.size >= MAX_REPORTS) return;
  seen.add(text);
  const body = JSON.stringify({
    message: text,
    stack: stack ? String(stack).slice(0, 4000) : undefined,
    url: location.pathname,
    release: import.meta.env.VITE_DOCUVATE_VERSION || undefined,
  });
  try {
    if (navigator.sendBeacon) navigator.sendBeacon('/api/v1/client-errors', new Blob([body], { type: 'application/json' }));
    else void fetch('/api/v1/client-errors', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true });
  } catch {
    /* reporting must never break the app */
  }
}

export function installErrorReporting() {
  window.addEventListener('error', (e) => {
    if (!isOwnScript(e.filename)) return;
    send(e.error?.message ?? e.message, e.error?.stack);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    // Failed API calls already surface to the user and reach the server's own error tracking.
    if (r && typeof r === 'object' && 'status' in r) return;
    send(r?.message ?? String(r), r?.stack);
  });
}

/** For React error boundaries. */
export function reportError(error) {
  send(error?.message ?? String(error), error?.stack);
}
