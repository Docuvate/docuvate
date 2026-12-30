// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { passwordRules, signUpErrorText, startMode } from '../src/lib/signUp.js';

test('only an installation without an account starts with the sign-up form', () => {
  assert.equal(startMode({ selfRegistration: true, firstAccount: true }), 'register');
  assert.equal(startMode({ selfRegistration: true, firstAccount: false }), 'password');
  assert.equal(startMode({ selfRegistration: false, firstAccount: true }), 'password');
  assert.equal(startMode(null), 'password');
});

test('password rules name what this installation requires', () => {
  assert.equal(passwordRules({ minLength: 12 }), 'Mindestens 12 Zeichen.');
  assert.equal(
    passwordRules({ minLength: 10, requireUpper: true, requireDigit: true }),
    'Mindestens 10 Zeichen, ein Großbuchstabe und eine Ziffer.'
  );
});

test('a refused address is told apart from closed registration', () => {
  const refused = { status: 403, code: 'SIGNUP_DISABLED' };
  assert.match(
    signUpErrorText(refused, { selfRegistration: true, firstAccount: true }),
    /DOCUVATE_BOOTSTRAP_ADMIN_EMAIL/
  );
  assert.match(
    signUpErrorText(refused, { selfRegistration: false, firstAccount: false }),
    /Einladung/
  );
  assert.match(signUpErrorText(refused, null), /Einladung/);
  assert.match(signUpErrorText({ status: 429 }, null), /Zu viele Versuche/);
  assert.match(signUpErrorText({ status: 500 }, null), /später/);
});
