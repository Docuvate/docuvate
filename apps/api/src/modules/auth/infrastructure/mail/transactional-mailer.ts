// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Logger } from '@nestjs/common';
import nodemailer from 'nodemailer';

import { parseMailEnv } from './mail-env.js';
import { resolvePasswordResetMailMode } from './password-reset-mailer.factory.js';

export interface TransactionalMail {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/** Sends one-off mails (confirmations, notices) for extensions, with the instance's SMTP settings. */
export interface TransactionalMailer {
  readonly configured: boolean;
  send(mail: TransactionalMail): Promise<void>;
}

/**
 * SMTP when configured; in development without SMTP the mail is logged instead (never in production,
 * where `configured` is false and `send` throws).
 */
export function createTransactionalMailer(
  env: NodeJS.ProcessEnv = process.env
): TransactionalMailer {
  const mode = resolvePasswordResetMailMode(env);
  const { transport, mailFrom } = parseMailEnv(env);
  if (transport && mailFrom && mode !== 'log') {
    const smtp = nodemailer.createTransport(transport);
    return {
      configured: true,
      async send(mail) {
        await smtp.sendMail({ from: mailFrom, ...mail });
      },
    };
  }
  const logger = new Logger('TransactionalMailer');
  const development = env.NODE_ENV !== 'production';
  return {
    configured: development,
    send(mail) {
      if (!development) return Promise.reject(new Error('SMTP is not configured'));
      logger.log(`mail to ${mail.to}: ${mail.subject}\n${mail.text}`);
      return Promise.resolve();
    },
  };
}
