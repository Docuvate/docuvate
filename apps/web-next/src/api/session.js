// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Sign-in and account security through Better Auth (same origin, /api/auth, session cookie). */
import { passkeyClient } from '@better-auth/passkey/client';
import { createAuthClient } from 'better-auth/client';
import { twoFactorClient } from 'better-auth/client/plugins';

let pendingTwoFactor = false;

export const authClient = createAuthClient({
  baseURL: window.location.origin,
  plugins: [
    // A second factor is asked for on the sign-in screen itself, not on another page.
    twoFactorClient({ onTwoFactorRedirect() { pendingTwoFactor = true; } }),
    passkeyClient(),
  ],
});

function message(error, fallback) {
  if (!error) return null;
  if (error.code === 'EMAIL_NOT_VERIFIED') return 'Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse. Wir haben Ihnen dazu gerade einen Link geschickt.';
  if (error.status === 401 || error.status === 400 || error.code === 'INVALID_EMAIL_OR_PASSWORD') return 'E-Mail oder Passwort stimmt nicht.';
  if (error.status === 429) return 'Zu viele Versuche. Bitte kurz warten.';
  return fallback;
}

/** The signed-in user, or null. */
export async function getSession() {
  const { data } = await authClient.getSession();
  return data && data.user ? data : null;
}

/** null when signed in, 'two-factor' when a code is needed, else an error text. */
export async function signIn(email, password) {
  pendingTwoFactor = false;
  const { data, error } = await authClient.signIn.email({ email, password });
  if (error) return message(error, 'Anmeldung ist gerade nicht möglich. Bitte später erneut versuchen.');
  if (pendingTwoFactor || data?.twoFactorRedirect) return 'two-factor';
  return null;
}

/** Whether an account can be created here, and whether it would be the first; null when unknown. */
export async function getSignUpStatus() {
  try {
    const res = await fetch('/api/v1/auth/sign-up-status', { signal: AbortSignal.timeout(5000) });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Creates the account. null on success, else the error with `status` and `code`. */
export async function signUp({ name, email, password, acceptTerms, callbackURL }) {
  const { error } = await authClient.signUp.email({ name, email, password, acceptTerms, callbackURL });
  return error ?? null;
}

export async function verifySecondFactor(code, { backup = false, trustDevice = false } = {}) {
  const { error } = backup
    ? await authClient.twoFactor.verifyBackupCode({ code, trustDevice })
    : await authClient.twoFactor.verifyTotp({ code, trustDevice });
  return error ? (error.status === 429 ? 'Zu viele Versuche. Bitte kurz warten.' : 'Der Code stimmt nicht.') : null;
}

export async function signInWithPasskey() {
  const { error } = await authClient.signIn.passkey();
  return error ? 'Anmeldung mit Passkey abgebrochen oder nicht möglich.' : null;
}

export async function signOut() {
  await authClient.signOut();
}

export function initials(name, email) {
  const src = (name || email || '?').trim();
  const parts = src.split(/[\s.@_-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts[1]?.[0] ?? '')).toUpperCase();
}
