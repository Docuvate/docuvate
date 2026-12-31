// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createTransactionalMailer } from './transactional-mailer.js';

export function verificationMail(to: string, url: string) {
  return {
    to,
    subject: 'Bestätigen Sie Ihre E-Mail-Adresse bei Docuvate',
    text: `Bitte bestätigen Sie Ihre E-Mail-Adresse:\n\n${url}\n\nDer Link gilt eine Stunde. Wenn Sie das nicht waren, können Sie diese Mail ignorieren.\n`,
  };
}

export function existingAccountMail(to: string, webOrigin: string) {
  return {
    to,
    subject: 'Sie haben schon ein Konto bei Docuvate',
    text: `Jemand wollte mit Ihrer Adresse ein Konto anlegen. Es gibt bereits eines.\n\n${webOrigin}\n\nWenn Sie Ihr Passwort nicht kennen, wählen Sie dort „Passwort vergessen?“. Wenn Sie das nicht waren, können Sie diese Mail ignorieren.\n`,
  };
}

/** Sends in the background: a slow or failing mail server must not fail or time the request. */
export function sendAccountMail(mail: ReturnType<typeof verificationMail>): void {
  void createTransactionalMailer()
    .send(mail)
    .catch((error: unknown) => {
      console.error('account mail not sent', mail.subject, error);
    });
}
