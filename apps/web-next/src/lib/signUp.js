// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Texts and decisions of the form that creates an account. */

const REQUIRED = [
  ['requireLower', 'ein Kleinbuchstabe'],
  ['requireUpper', 'ein Großbuchstabe'],
  ['requireDigit', 'eine Ziffer'],
  ['requireSymbol', 'ein Sonderzeichen'],
];

/** The password rules of this installation in one sentence. */
export function passwordRules(policy) {
  const parts = [
    `mindestens ${policy.minLength} Zeichen`,
    ...REQUIRED.filter(([rule]) => policy[rule]).map(([, text]) => text),
  ];
  const last = parts.pop();
  const text = parts.length ? `${parts.join(', ')} und ${last}` : last;
  return text[0].toUpperCase() + text.slice(1) + '.';
}

/**
 * Which form a signed-out person sees first. Only an installation without any account starts with
 * the sign-up form; where registration is open, the sign-in form links to it.
 */
export function startMode(status) {
  return status?.selfRegistration && status.firstAccount ? 'register' : 'password';
}

/** Why the account was not created. `status` is the sign-up status after the failed attempt. */
export function signUpErrorText(error, status) {
  if (error.status === 429) return 'Zu viele Versuche. Bitte kurz warten.';
  switch (error.code) {
    case 'SIGNUP_DISABLED':
      return status?.selfRegistration && status.firstAccount
        ? 'Das erste Konto ist für eine andere E-Mail-Adresse vorgesehen. Verwenden Sie die Adresse, die auf dem Server unter DOCUVATE_BOOTSTRAP_ADMIN_EMAIL eingetragen ist.'
        : 'Neue Konten gibt es hier nur mit einer Einladung. Wenden Sie sich an die Person, die Docuvate bei Ihnen verwaltet.';
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'Für diese E-Mail-Adresse gibt es schon ein Konto.';
    case 'TERMS_NOT_ACCEPTED':
      return 'Bitte stimmen Sie den Bedingungen zu.';
    case 'INVALID_EMAIL':
      return 'Diese E-Mail-Adresse ist ungültig.';
    case 'AUTH_PASSWORD_POLICY_VIOLATION':
    case 'PASSWORD_TOO_SHORT':
    case 'PASSWORD_TOO_LONG':
      return 'Das Passwort erfüllt die Regeln nicht oder ist aus Datenlecks bekannt. Wählen Sie ein anderes.';
    default:
      return 'Das Konto konnte nicht angelegt werden. Bitte später erneut versuchen.';
  }
}
