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

// Kept from the sign-in until the page that sets up a second way has asked for it, so nobody types it twice.
let typedPassword = '';
export function takeTypedPassword() {
  const password = typedPassword;
  typedPassword = '';
  return password;
}

/** null when signed in, 'two-factor' when a code is needed, 'passkey' when only that works, else an error text. */
export async function signIn(email, password) {
  pendingTwoFactor = false;
  const { data, error } = await authClient.signIn.email({ email, password });
  if (error?.code === 'PASSKEY_REQUIRED') return 'passkey';
  if (error) return message(error, 'Anmeldung ist gerade nicht möglich. Bitte später erneut versuchen.');
  if (pendingTwoFactor || data?.twoFactorRedirect) return 'two-factor';
  typedPassword = password;
  return null;
}

/** Signs in without password, phone or passkey. null on success, else an error text. */
export async function signInWithRecoveryCode({ email, code, newPassword }) {
  const { error } = await authClient.$fetch('/sign-in/recovery-code', {
    method: 'POST',
    body: { email, code, ...(newPassword ? { newPassword } : {}) },
  });
  if (!error) return null;
  if (error.status === 429) return 'Zu viele Versuche. Bitte kurz warten.';
  if (error.code === 'INVALID_RECOVERY_CODE') return 'E-Mail oder Wiederherstellungscode stimmt nicht.';
  if (newPassword && error.status === 400) return 'Das neue Passwort erfüllt die Regeln nicht oder ist aus Datenlecks bekannt.';
  return 'Anmeldung ist gerade nicht möglich. Bitte später erneut versuchen.';
}

const protection = async (path, options) => {
  const { data, error } = await authClient.$fetch('/sign-in-protection/' + path, options);
  if (error) throw new Error(ownerError(error));
  return data;
};
/** What to tell when a change of the sign-in was refused. */
export const ownerError = (error) =>
  error.status === 429
    ? 'Zu viele Versuche. Bitte kurz warten.'
    : ['NOT_CONFIRMED', 'INVALID_PASSWORD', 'CONFIRMATION_REQUIRED'].includes(error.code)
      ? 'Das Passwort stimmt nicht.'
      : 'Das hat nicht geklappt. Bitte versuchen Sie es noch einmal.';

/** { hasPassword, twoFactor, passkeys, recoveryCodes, required, setupRequired } */
export const signInProtection = () => protection('state', { method: 'GET' });
/** `proof`: { password }, or { email } for accounts without one. */
export const newRecoveryCodes = async (proof) =>
  (await protection('recovery-codes', { method: 'POST', body: proof })).codes;

/** Adds a passkey of this device after the password. Throws with a readable message. */
export async function addPasskey(proof, name) {
  await protection('confirm', { method: 'POST', body: proof });
  const { error } = await authClient.passkey.addPasskey({ name });
  if (error) throw new Error('Passkey nicht angelegt. Vielleicht wurde abgebrochen, oder dieses Gerät hat schon einen.');
}

export async function removePasskey(proof, id) {
  await protection('confirm', { method: 'POST', body: proof });
  const { error } = await authClient.passkey.deletePasskey({ id });
  if (error) throw new Error(ownerError(error));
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
  if (!error) typedPassword = password;
  return error ?? null;
}

export async function verifySecondFactor(code, { trustDevice = false } = {}) {
  const { error } = await authClient.twoFactor.verifyTotp({ code, trustDevice });
  return error ? (error.status === 429 ? 'Zu viele Versuche. Bitte kurz warten.' : 'Der Code stimmt nicht.') : null;
}

/** A recovery code from before each account had its own list; it only replaces the code of the app. */
export async function verifyOldBackupCode(code) {
  const { error } = await authClient.twoFactor.verifyBackupCode({ code });
  return !error;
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
