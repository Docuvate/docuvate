// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { t } from '../i18n.js';

/* Same-origin Docuvate API (nginx proxies /api to the API). The session is the Better Auth cookie. */

const STATUS_TEXT = {
  403: 'Dafür fehlt Ihnen die Berechtigung.',
  404: 'Der Eintrag wurde nicht gefunden.',
  409: 'Der Eintrag wurde inzwischen geändert. Bitte neu laden.',
  413: 'Die Datei ist zu groß.',
  429: 'Zu viele Anfragen. Bitte kurz warten.',
};
const isKey = (text) => /^[a-z]\w*(\.\w+)+$/i.test(text);

/** `message` is always readable German text; `key` is the error key of the API, if it sent one. */
class ApiError extends Error {
  constructor(status, body) {
    const raw = String((body && (body.detail || body.title || body.message)) || '');
    const key = isKey(raw) ? raw : undefined;
    const generic = STATUS_TEXT[status] ?? `Der Server meldet einen Fehler (${status}).`;
    super(key ? (t(key) ?? generic) : raw || generic);
    this.key = key;
    this.status = status;
    this.body = body;
  }
}

const unauthorizedListeners = new Set();

/** Called when any request answers 401: the app shows the sign-in screen again. */
export function onUnauthorized(listener) {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

const refusalListeners = new Set();

/** Called with the error when a request answers 402: an extension refuses it for now. */
export function onRefused(listener) {
  refusalListeners.add(listener);
  return () => refusalListeners.delete(listener);
}

export async function api(path, { method = 'GET', body, headers, raw } = {}) {
  const init = {
    method,
    credentials: 'include',
    headers: { accept: 'application/json', ...headers },
  };
  if (body instanceof FormData) init.body = body;
  else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers['content-type'] = 'application/json';
  }
  const res = await fetch(`/api/v1${path}`, init);
  if (res.status === 401) for (const l of unauthorizedListeners) l();
  if (raw) {
    if (!res.ok) throw new ApiError(res.status, null);
    return res;
  }
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    const error = new ApiError(res.status, data);
    if (res.status === 402) for (const l of refusalListeners) l(error);
    throw error;
  }
  return data;
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
