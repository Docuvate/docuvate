// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { z } from 'zod';

import type { ConnectorConfigurationInput } from '../../../domain/connector.types.js';

const optionalText = z
  .string()
  .transform((v) => v.trim())
  .transform((v) => (v === '' ? undefined : v))
  .optional();

/** IMAP account settings as an administrator or user types them; cleaned here, never echoed. */
const imapCredentialsSchema = z.object({
  host: z
    .string()
    .transform((v) =>
      v
        .trim()
        .replace(/^imaps?:\/\//i, '')
        .replace(/\/+$/, '')
    )
    .pipe(
      z
        .string()
        .min(1)
        .max(253)
        .regex(/^[^\s/@:]+$/, 'must be a host name without port')
    ),
  port: optionalText.pipe(
    z
      .string()
      .regex(/^\d{1,5}$/)
      .transform(Number)
      .refine((n) => n >= 1 && n <= 65535)
      .optional()
  ),
  security: optionalText
    .transform((v) => v?.toLowerCase())
    .pipe(z.enum(['tls', 'starttls']).optional()),
  username: z
    .string()
    .transform((v) => v.trim())
    .pipe(z.string().min(1).max(320)),
  // Taken as typed; only a trailing line break from a pasted value goes.
  password: z
    .string()
    .transform((v) => v.replace(/[\r\n]+$/, ''))
    .pipe(z.string().min(1).max(1000)),
  folder: optionalText.pipe(z.string().max(500).optional()),
  import_since: optionalText.pipe(z.iso.date().optional()),
});

export interface ImapSettings {
  host: string;
  port: number;
  security: 'tls' | 'starttls';
  username: string;
  password: string;
  folder: string;
  importSince: Date | null;
}

export type ImapSettingsResult =
  { ok: true; settings: ImapSettings } | { ok: false; field: string };

export function parseImapSettings(input: ConnectorConfigurationInput): ImapSettingsResult {
  const parsed = imapCredentialsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, field: String(parsed.error.issues[0]?.path[0] ?? 'host') };
  }
  const d = parsed.data;
  const security = d.security ?? (d.port === 143 ? 'starttls' : 'tls');
  return {
    ok: true,
    settings: {
      host: d.host,
      port: d.port ?? (security === 'tls' ? 993 : 143),
      security,
      username: d.username,
      password: d.password,
      folder: d.folder ?? 'INBOX',
      importSince: d.import_since ? new Date(`${d.import_since}T00:00:00Z`) : null,
    },
  };
}
