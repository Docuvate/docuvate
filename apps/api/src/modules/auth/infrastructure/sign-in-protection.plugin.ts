// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { APIError, type BetterAuthPlugin } from 'better-auth';
import {
  createAuthEndpoint,
  createAuthMiddleware,
  getSessionFromCtx,
  sensitiveSessionMiddleware,
  sessionMiddleware,
} from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { symmetricEncrypt } from 'better-auth/crypto';
import type pg from 'pg';
import { z } from 'zod';

import { recordAuditEvent } from '../../../shared/infrastructure/audit/audit-log.js';
import { assertConfirmed } from '../../account/application/confirm-owner.js';
import { generateRecoveryCodes, hashRecoveryCode } from '../domain/recovery-codes.js';
import { loadSignInProtection } from './sign-in-protection.js';

const CONFIRMED_MS = 5 * 60_000;
/** Whoever only finds a browser signed in must not add or remove a way to sign in. */
const NEEDS_CONFIRMATION = new Set([
  '/passkey/verify-registration',
  '/passkey/delete-passkey',
  '/unlink-account',
]);
const confirmationOf = (sessionId: string): string => `sign-in-change:${sessionId}`;

const proof = z.object({
  password: z.string().max(128).optional(),
  email: z.string().max(320).optional(),
});

function refuse(status: 'BAD_REQUEST' | 'FORBIDDEN' | 'UNAUTHORIZED', code: string): never {
  // eslint-disable-next-line @typescript-eslint/only-throw-error -- better-auth's own error type
  throw APIError.from(status, { code, message: code });
}

async function assertOwner(
  pool: pg.Pool,
  userId: string,
  given: z.infer<typeof proof>,
  passwords: { verify: (data: { hash: string; password: string }) => Promise<boolean> }
): Promise<void> {
  try {
    await assertConfirmed(pool, userId, given, (hash, password) =>
      passwords.verify({ hash, password })
    );
  } catch {
    refuse('BAD_REQUEST', 'NOT_CONFIRMED');
  }
}

/** Recovery codes for every way to sign in, and the password before one is added or removed. */
export function signInProtection(pool: pg.Pool) {
  return {
    id: 'sign-in-protection',
    rateLimit: [
      // Every page load asks for the state, and an office shares one address.
      { pathMatcher: (path: string) => path === '/sign-in-protection/state', window: 10, max: 100 },
      {
        pathMatcher: (path: string) => path.startsWith('/sign-in-protection/'),
        window: 60,
        max: 10,
      },
    ],
    hooks: {
      before: [
        {
          matcher: (ctx) => NEEDS_CONFIRMATION.has(ctx.path ?? ''),
          handler: createAuthMiddleware(async (ctx) => {
            const session = await getSessionFromCtx(ctx);
            if (!session) refuse('UNAUTHORIZED', 'UNAUTHORIZED');
            const used = await pool.query(
              `DELETE FROM verification WHERE identifier = $1 AND "expiresAt" > now() RETURNING id`,
              [confirmationOf(session.session.id)]
            );
            if (!used.rowCount) refuse('FORBIDDEN', 'CONFIRMATION_REQUIRED');
          }),
        },
      ],
    },
    endpoints: {
      signInProtectionState: createAuthEndpoint(
        '/sign-in-protection/state',
        { method: 'GET', use: [sessionMiddleware] },
        async (ctx) => ctx.json(await loadSignInProtection(pool, ctx.context.session.user.id))
      ),
      /** Asks for the password once; the next change of a way to sign in may then follow. */
      confirmSignInChange: createAuthEndpoint(
        '/sign-in-protection/confirm',
        { method: 'POST', body: proof, use: [sensitiveSessionMiddleware] },
        async (ctx) => {
          const { session, user } = ctx.context.session;
          await assertOwner(pool, user.id, ctx.body, ctx.context.password);
          await ctx.context.internalAdapter.createVerificationValue({
            identifier: confirmationOf(session.id),
            value: user.id,
            expiresAt: new Date(Date.now() + CONFIRMED_MS),
          });
          return ctx.json({ confirmed: true });
        }
      ),
      /** New codes, shown once. Earlier ones stop working, also those of the two-factor plugin. */
      renewRecoveryCodes: createAuthEndpoint(
        '/sign-in-protection/recovery-codes',
        { method: 'POST', body: proof, use: [sensitiveSessionMiddleware] },
        async (ctx) => {
          const userId = ctx.context.session.user.id;
          await assertOwner(pool, userId, ctx.body, ctx.context.password);
          const codes = generateRecoveryCodes();
          const none = await symmetricEncrypt({ key: ctx.context.secretConfig, data: '[]' });
          await pool.query(
            `WITH gone AS (DELETE FROM recovery_codes WHERE user_id = $1),
                  old AS (UPDATE "twoFactor" SET "backupCodes" = $3 WHERE "userId" = $1)
             INSERT INTO recovery_codes (user_id, code_hash) SELECT $1, unnest($2::text[])`,
            [userId, codes.map((c) => hashRecoveryCode(ctx.context.secret, userId, c)), none]
          );
          await recordAuditEvent(pool, {
            actorId: userId,
            actorKind: 'user',
            action: 'auth.recovery-codes-renewed',
            outcome: 'success',
          });
          return ctx.json({ codes });
        }
      ),
      /** Signs in without password, phone or passkey, and sets a new password if one is given. */
      signInWithRecoveryCode: createAuthEndpoint(
        '/sign-in/recovery-code',
        {
          method: 'POST',
          body: z.object({
            email: z.string().max(320),
            code: z.string().max(64),
            newPassword: z.string().min(1).max(128).optional(),
          }),
        },
        async (ctx) => {
          const { email, code, newPassword } = ctx.body;
          const { internalAdapter, password, secret } = ctx.context;
          const found = await internalAdapter.findUserByEmail(email.trim().toLowerCase());
          const userId = found?.user.id ?? '';
          const used = await pool.query(
            `DELETE FROM recovery_codes WHERE user_id = $1 AND code_hash = $2 RETURNING user_id`,
            [userId, hashRecoveryCode(secret, userId, code)]
          );
          if (!found || !used.rowCount) refuse('UNAUTHORIZED', 'INVALID_RECOVERY_CODE');
          const session = await internalAdapter.createSession(userId);
          if (newPassword) {
            await internalAdapter.updatePassword(userId, await password.hash(newPassword));
            await pool.query(`DELETE FROM session WHERE "userId" = $1 AND id <> $2`, [
              userId,
              session.id,
            ]);
          }
          await setSessionCookie(ctx, { session, user: found.user });
          await recordAuditEvent(pool, {
            actorId: userId,
            actorKind: 'user',
            action: 'auth.recovery-code-used',
            outcome: 'success',
            clientAddress: session.ipAddress ?? null,
          });
          return ctx.json({ signedIn: true });
        }
      ),
    },
  } satisfies BetterAuthPlugin;
}
