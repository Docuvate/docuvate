// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { InstallationMembershipService } from '../../src/modules/auth/infrastructure/installation-membership.service.js';
import { AUTH_PASSWORD, authApp } from './helpers/auth-app.js';
import { getIntegrationPool } from './pg-pool.js';

const EMAIL = 'erika@example.com';
const NEXT_PASSWORD = 'AnderesGeheimnis47!';

const codesOf = ({ codes }: Record<string, unknown>): string[] =>
  Array.isArray(codes) ? codes.map(String) : [];

describe('ways to sign in (integration)', () => {
  const pool = getIntegrationPool();
  let http: Awaited<ReturnType<typeof authApp>>;
  let cookie: string;
  let userId: string;

  const missing = async () =>
    (await new InstallationMembershipService(pool).loadForUser(userId)).secondFactorMissing;
  const addPasskey = () =>
    pool.query(
      `INSERT INTO passkey (id, name, "publicKey", "userId", "credentialID", counter, "deviceType", "backedUp")
       VALUES ('pk1', 'Laptop', 'x', $1, 'cred1', 0, 'multiDevice', true)`,
      [userId]
    );

  beforeAll(async () => {
    process.env.DV_ALLOW_SIGNUP = 'true';
    http = await authApp();
  });
  afterAll(async () => {
    delete process.env.DV_ALLOW_SIGNUP;
    await http.close();
  });
  beforeEach(async () => {
    await pool.query(`DELETE FROM verification`);
    await pool.query(`DELETE FROM "user"`);
    const signedUp = await http.post('/sign-up/email', {
      email: EMAIL,
      password: AUTH_PASSWORD,
      name: 'Erika',
    });
    expect(signedUp.status).toBe(200);
    cookie = signedUp.cookie;
    userId = (await pool.query<{ id: string }>(`SELECT id FROM "user"`)).rows[0]?.id ?? '';
  });

  it('accepts a password alone, unless the operator requires more', async () => {
    expect(await missing()).toBe(false);
    process.env.DOCUVATE_REQUIRE_SECOND_FACTOR = 'true';
    expect(await missing()).toBe(true);
    expect((await http.get('/sign-in-protection/state', cookie)).body).toMatchObject({
      required: true,
      setupRequired: true,
    });
    await addPasskey();
    expect(await missing()).toBe(false);
    delete process.env.DOCUVATE_REQUIRE_SECOND_FACTOR;
  });

  it('refuses the password of an account with only a passkey, without a session', async () => {
    await addPasskey();
    await pool.query(`DELETE FROM session`);
    const refused = await http.post('/sign-in/email', { email: EMAIL, password: AUTH_PASSWORD });
    expect(refused.body.code).toBe('PASSKEY_REQUIRED');
    expect((await pool.query(`SELECT 1 FROM session`)).rowCount).toBe(0);
    const wrong = await http.post('/sign-in/email', { email: EMAIL, password: 'falsch-falsch' });
    expect(wrong.body.code).toBe('INVALID_EMAIL_OR_PASSWORD');
  });

  it('removes a passkey only after the password, once per confirmation', async () => {
    await addPasskey();
    const remove = () => http.post('/passkey/delete-passkey', { id: 'pk1' }, cookie);
    expect((await remove()).body.code).toBe('CONFIRMATION_REQUIRED');
    const confirm = (password: string) =>
      http.post('/sign-in-protection/confirm', { password }, cookie);
    expect((await confirm('falsch')).body.code).toBe('NOT_CONFIRMED');
    expect((await remove()).body.code).toBe('CONFIRMATION_REQUIRED');
    expect((await confirm(AUTH_PASSWORD)).status).toBe(200);
    expect((await remove()).status).toBe(200);
    expect((await remove()).body.code).toBe('CONFIRMATION_REQUIRED');
    expect((await http.post('/passkey/verify-registration', { response: {} }, cookie)).body.code).toBe(
      'CONFIRMATION_REQUIRED'
    );
  });

  it('signs in with a recovery code, once, and can replace the password', async () => {
    const renewed = await http.post(
      '/sign-in-protection/recovery-codes',
      { password: AUTH_PASSWORD },
      cookie
    );
    const codes = codesOf(renewed.body);
    expect(codes).toHaveLength(10);
    const stored = await pool.query<{ code_hash: string }>(`SELECT code_hash FROM recovery_codes`);
    expect(stored.rows.some((r) => codes.includes(r.code_hash))).toBe(false);

    const use = (body: object) => http.post('/sign-in/recovery-code', { email: EMAIL, ...body });
    expect((await use({ code: 'aaaaa-aaaaa' })).body.code).toBe('INVALID_RECOVERY_CODE');
    const weak = await use({ code: codes[0], newPassword: 'kurz' });
    expect(weak.status).toBeGreaterThanOrEqual(400);
    const signedIn = await use({ code: codes[0]?.toUpperCase(), newPassword: NEXT_PASSWORD });
    expect(signedIn.status).toBe(200);
    expect((await http.get('/get-session', signedIn.cookie)).body.user).toMatchObject({
      email: EMAIL,
    });
    // Whoever knew the old password is out, and the code is used up.
    expect((await http.get('/get-session', cookie)).body.user).toBeUndefined();
    expect((await use({ code: codes[0] })).body.code).toBe('INVALID_RECOVERY_CODE');
    expect((await http.post('/sign-in/email', { email: EMAIL, password: NEXT_PASSWORD })).status).toBe(
      200
    );
    expect((await http.get('/sign-in-protection/state', signedIn.cookie)).body).toMatchObject({
      recoveryCodes: 9,
      required: false,
      setupRequired: false,
    });
  });

  it('replaces the earlier recovery codes', async () => {
    const renew = async () =>
      codesOf(
        (await http.post('/sign-in-protection/recovery-codes', { password: AUTH_PASSWORD }, cookie))
          .body
      );
    const [old] = await renew();
    await renew();
    const refused = await http.post('/sign-in/recovery-code', { email: EMAIL, code: old });
    expect(refused.body.code).toBe('INVALID_RECOVERY_CODE');
  });

  it('keeps the address and changes the name', async () => {
    expect((await http.post('/change-email', { newEmail: 'x@example.com' }, cookie)).status).toBe(400);
    expect((await http.post('/update-user', { name: 'Erika M.' }, cookie)).status).toBe(200);
  });
});
