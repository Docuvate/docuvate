// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Better Auth endpoints under /api/auth. */

async function auth(path, body) {
  const res = await fetch(`/api/auth${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'include',
    headers: body === undefined ? { accept: 'application/json' } : { 'content-type': 'application/json', accept: 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  return { ok: res.ok, status: res.status, data };
}

/** The signed-in user, or null. */
export async function getSession() {
  const r = await auth('/get-session');
  return r.ok && r.data && r.data.user ? r.data : null;
}

export async function signIn(email, password) {
  const r = await auth('/sign-in/email', { email, password });
  if (r.ok) return null;
  if (r.status === 401 || r.status === 400) return 'E-Mail oder Passwort stimmt nicht.';
  if (r.status === 429) return 'Zu viele Versuche. Bitte kurz warten.';
  return 'Anmeldung ist gerade nicht möglich. Bitte später erneut versuchen.';
}

export async function signOut() {
  await auth('/sign-out', {});
}

export function initials(name, email) {
  const src = (name || email || '?').trim();
  const parts = src.split(/[\s.@_-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
}
