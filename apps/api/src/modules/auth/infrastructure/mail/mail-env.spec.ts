// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { describe, expect, it } from 'vitest';

import { normalizeSmtpUrl, parseMailEnv } from './mail-env.js';

describe('normalizeSmtpUrl', () => {
  it('encodes special characters in user and password', () => {
    expect(
      normalizeSmtpUrl('smtps://no-reply@docuvate.de:p@ss:w/rd#1?x%@mail.example.com:465')
    ).toBe('smtps://no-reply%40docuvate.de:p%40ss%3Aw%2Frd%231%3Fx%25@mail.example.com:465');
  });

  it('leaves an already encoded URL unchanged', () => {
    const url = 'smtps://no-reply%40docuvate.de:p%40ss%3Aw@mail.example.com:465';
    expect(normalizeSmtpUrl(url)).toBe(url);
  });

  it('accepts URLs without credentials and strips quotes and spaces', () => {
    expect(normalizeSmtpUrl('  "smtp://mailpit:1025" ')).toBe('smtp://mailpit:1025');
  });

  it('rejects anything that is not an smtp(s) URL with a host', () => {
    expect(normalizeSmtpUrl('https://mail.example.com')).toBeNull();
    expect(normalizeSmtpUrl('smtps://user:pw@')).toBeNull();
    expect(normalizeSmtpUrl('mail.example.com:465')).toBeNull();
  });

  it('produces a URL whose credentials decode to the original text', () => {
    const url = new URL(normalizeSmtpUrl('smtps://a@b.de:pa:ss@h.example.com') ?? '');
    expect(decodeURIComponent(url.username)).toBe('a@b.de');
    expect(decodeURIComponent(url.password)).toBe('pa:ss');
  });
});

describe('parseMailEnv', () => {
  it('trims, drops empty values and normalizes SMTP_URL', () => {
    expect(parseMailEnv({ SMTP_URL: ' smtps://u:p@w@h.example.com ', MAIL_FROM: '  ' })).toEqual({
      transport: 'smtps://u:p%40w@h.example.com',
      mailFrom: undefined,
    });
  });

  it('fails on an invalid SMTP_URL without echoing it', () => {
    expect(() => parseMailEnv({ SMTP_URL: 'nonsense-secret-pw' })).toThrow(
      /Invalid mail configuration/
    );
    expect(() => parseMailEnv({ SMTP_URL: 'nonsense-secret-pw' })).not.toThrow(/secret-pw/);
  });

  it('builds transport options from single variables; the password stays as typed', () => {
    expect(
      parseMailEnv({
        SMTP_HOST: ' mail.example.com ',
        SMTP_PORT: '465',
        SMTP_USER: 'no-reply@docuvate.de',
        SMTP_PASSWORD: 'p@ss:w/rd#1?x%\n',
        MAIL_FROM: 'Docuvate <no-reply@docuvate.de>',
      })
    ).toEqual({
      transport: {
        host: 'mail.example.com',
        port: 465,
        secure: true,
        requireTLS: false,
        ignoreTLS: false,
        auth: { user: 'no-reply@docuvate.de', pass: 'p@ss:w/rd#1?x%' },
      },
      mailFrom: 'Docuvate <no-reply@docuvate.de>',
    });
  });

  it('defaults to STARTTLS on other ports and allows plain text for development', () => {
    expect(parseMailEnv({ SMTP_HOST: 'h' }).transport).toMatchObject({
      port: 587,
      secure: false,
      requireTLS: true,
    });
    expect(
      parseMailEnv({ SMTP_HOST: 'mailpit', SMTP_PORT: '1025', SMTP_SECURITY: 'NONE' }).transport
    ).toMatchObject({
      secure: false,
      requireTLS: false,
      ignoreTLS: true,
    });
  });

  it('prefers single variables over SMTP_URL', () => {
    const t = parseMailEnv({ SMTP_URL: 'smtp://x:y@old:25', SMTP_HOST: 'new' }).transport;
    expect(t).toMatchObject({ host: 'new' });
  });

  it('rejects inconsistent settings without echoing the password', () => {
    expect(() => parseMailEnv({ SMTP_HOST: 'h', SMTP_USER: 'u' })).toThrow(/set together/);
    expect(() => parseMailEnv({ SMTP_USER: 'u', SMTP_PASSWORD: 'topsecret' })).toThrow(/SMTP_HOST/);
    expect(() => parseMailEnv({ SMTP_USER: 'u', SMTP_PASSWORD: 'topsecret' })).not.toThrow(
      /topsecret/
    );
    expect(() => parseMailEnv({ SMTP_HOST: 'h', SMTP_PORT: 'abc' })).toThrow(/port/);
    expect(() => parseMailEnv({ SMTP_HOST: 'h', SMTP_SECURITY: 'ssl' })).toThrow(/SMTP_SECURITY/);
  });
});
