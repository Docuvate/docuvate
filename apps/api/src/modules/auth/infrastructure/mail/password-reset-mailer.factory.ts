// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { PasswordResetMailerPort } from '../../domain/password-reset-mailer.port.js';
import { LoggingPasswordResetMailerAdapter } from './logging-password-reset-mailer.adapter.js';
import { parseMailEnv } from './mail-env.js';
import { SmtpPasswordResetMailerAdapter } from './smtp-password-reset-mailer.adapter.js';

type PasswordResetMailMode = 'auto' | 'log' | 'smtp';

export function resolvePasswordResetMailMode(
  env: NodeJS.ProcessEnv = process.env
): PasswordResetMailMode {
  const raw = env.PASSWORD_RESET_MAIL_MODE?.trim().toLowerCase();
  if (raw === 'log' || raw === 'smtp' || raw === 'auto') {
    return raw;
  }
  return 'auto';
}

export function createPasswordResetMailer(
  env: NodeJS.ProcessEnv = process.env
): PasswordResetMailerPort {
  const mode = resolvePasswordResetMailMode(env);
  const { transport, mailFrom } = parseMailEnv(env);
  const isProduction = env.NODE_ENV === 'production';

  if (mode === 'log') {
    if (isProduction) {
      throw new Error('PASSWORD_RESET_MAIL_MODE=log is not allowed when NODE_ENV=production');
    }
    return new LoggingPasswordResetMailerAdapter();
  }

  if (mode === 'smtp') {
    if (!transport || !mailFrom) {
      throw new Error(
        'SMTP_HOST (or SMTP_URL) and MAIL_FROM are required for SMTP password-reset mail'
      );
    }
    return new SmtpPasswordResetMailerAdapter({ transport, mailFrom });
  }

  if (transport) {
    if (!mailFrom) {
      throw new Error(
        'SMTP_HOST (or SMTP_URL) and MAIL_FROM are required for SMTP password-reset mail'
      );
    }
    return new SmtpPasswordResetMailerAdapter({ transport, mailFrom });
  }

  if (isProduction) {
    throw new Error(
      'Password reset mail is not configured: set SMTP_HOST (or SMTP_URL) and MAIL_FROM, or use Mailpit in dev only'
    );
  }

  return new LoggingPasswordResetMailerAdapter();
}
