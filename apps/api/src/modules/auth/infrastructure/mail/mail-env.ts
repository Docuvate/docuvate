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
  const value = raw
    .trim()
    .replace(/^(["'])(.*)\1$/s, '$2')
    .trim();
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

/** nodemailer transport options built from the single SMTP_* variables. */
export interface SmtpTransportOptions {
  host: string;
  port: number;
  secure: boolean;
  requireTLS: boolean;
  ignoreTLS: boolean;
  auth?: { user: string; pass: string };
}

const SECURITY = ['tls', 'starttls', 'none'] as const;

/**
 * Mail settings from the environment, cleaned up. Messages never include the password.
 * Preferred: SMTP_HOST, SMTP_PORT, SMTP_SECURITY (tls | starttls | none), SMTP_USER, SMTP_PASSWORD.
 * Alternative: SMTP_URL (smtp[s]://user:password@host:port). Single variables win when both are set.
 */
const mailEnvSchema = z
  .object({
    SMTP_HOST: optionalText,
    SMTP_PORT: optionalText.pipe(
      z
        .string()
        .regex(/^\d{1,5}$/, 'must be a port number')
        .transform(Number)
        .refine((n) => n >= 1 && n <= 65535, 'must be between 1 and 65535')
        .optional()
    ),
    SMTP_SECURITY: optionalText
      .transform((v) => v?.toLowerCase())
      .pipe(z.enum(SECURITY).optional()),
    SMTP_USER: optionalText,
    // The password is taken as typed: no trimming of inner characters, no escaping needed.
    SMTP_PASSWORD: z
      .string()
      .transform((v) => v.replace(/[\r\n]+$/, ''))
      .transform((v) => (v === '' ? undefined : v))
      .optional(),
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
  })
  .superRefine((v, ctx) => {
    if ((v.SMTP_USER === undefined) !== (v.SMTP_PASSWORD === undefined)) {
      ctx.addIssue({
        code: 'custom',
        path: [v.SMTP_USER === undefined ? 'SMTP_USER' : 'SMTP_PASSWORD'],
        message: 'SMTP_USER and SMTP_PASSWORD must be set together',
      });
    }
    if (v.SMTP_HOST === undefined && (v.SMTP_USER !== undefined || v.SMTP_PORT !== undefined)) {
      ctx.addIssue({
        code: 'custom',
        path: ['SMTP_HOST'],
        message: 'is required with other SMTP_* settings',
      });
    }
  });

interface MailEnv {
  /** A ready transport description (nodemailer accepts both shapes), or undefined when unset. */
  transport?: SmtpTransportOptions | string;
  mailFrom?: string;
}

export function parseMailEnv(env: NodeJS.ProcessEnv = process.env): MailEnv {
  const result = mailEnvSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ');
    throw new Error(`Invalid mail configuration: ${problems}`);
  }
  const d = result.data;
  if (d.SMTP_HOST === undefined) return { transport: d.SMTP_URL, mailFrom: d.MAIL_FROM };
  const port = d.SMTP_PORT ?? 587;
  const security = d.SMTP_SECURITY ?? (port === 465 ? 'tls' : 'starttls');
  return {
    transport: {
      host: d.SMTP_HOST,
      port,
      secure: security === 'tls',
      requireTLS: security === 'starttls',
      ignoreTLS: security === 'none',
      ...(d.SMTP_USER !== undefined && d.SMTP_PASSWORD !== undefined
        ? { auth: { user: d.SMTP_USER, pass: d.SMTP_PASSWORD } }
        : {}),
    },
    mailFrom: d.MAIL_FROM,
  };
}
