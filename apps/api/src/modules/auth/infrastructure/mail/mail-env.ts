// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { z } from 'zod';

const SCHEME = /^(smtps?):\/\//i;

/** Percent-encodes a URL user or password; text that already decodes cleanly stays as it is. */
function encodeUserinfoPart(part: string): string {
  if (/%[0-9A-Fa-f]{2}/.test(part)) {
    try {
      return encodeURIComponent(decodeURIComponent(part));
    } catch {
      // A stray `%` next to valid escapes: treat the whole text as raw.
    }
  }
  return encodeURIComponent(part);
}

/**
 * Makes a hand-written SMTP URL safe for the mail library: the user name and password may contain
 * `@ : / # ? %` unencoded. The user info ends at the last `@`; the user name ends at the first `:`.
 * Returns null when the result is not a usable `smtp(s)://host[:port]` URL.
 */
export function normalizeSmtpUrl(raw: string): string | null {
  const value = raw.trim().replace(/^(["'])(.*)\1$/s, '$2').trim();
  const scheme = SCHEME.exec(value);
  if (!scheme) return null;
  const rest = value.slice(scheme[0].length);
  const at = rest.lastIndexOf('@');
  let userinfo = '';
  let target = rest;
  if (at >= 0) {
    userinfo = rest.slice(0, at);
    target = rest.slice(at + 1);
  }
  let rebuilt = `${scheme[1].toLowerCase()}://`;
  if (userinfo) {
    const colon = userinfo.indexOf(':');
    const user = colon < 0 ? userinfo : userinfo.slice(0, colon);
    rebuilt += encodeUserinfoPart(user);
    if (colon >= 0) rebuilt += ':' + encodeUserinfoPart(userinfo.slice(colon + 1));
    rebuilt += '@';
  }
  rebuilt += target;
  try {
    const url = new URL(rebuilt);
    if (!url.hostname) return null;
    return rebuilt;
  } catch {
    return null;
  }
}

const optionalText = z
  .string()
  .transform((v) => v.trim())
  .transform((v) => (v === '' ? undefined : v))
  .optional();

/** Mail settings from the environment, cleaned up. Messages never include the password. */
export const mailEnvSchema = z.object({
  SMTP_URL: optionalText.transform((v, ctx) => {
    if (v === undefined) return undefined;
    const normalized = normalizeSmtpUrl(v);
    if (normalized === null) {
      ctx.addIssue({
        code: 'custom',
        message: 'must look like smtp://[user:password@]host[:port] or smtps://… (value hidden)',
      });
      return z.NEVER;
    }
    return normalized;
  }),
  MAIL_FROM: optionalText,
});

export interface MailEnv {
  smtpUrl?: string;
  mailFrom?: string;
}

export function parseMailEnv(env: NodeJS.ProcessEnv = process.env): MailEnv {
  const result = mailEnvSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ');
    throw new Error(`Invalid mail configuration: ${problems}`);
  }
  return { smtpUrl: result.data.SMTP_URL, mailFrom: result.data.MAIL_FROM };
}
