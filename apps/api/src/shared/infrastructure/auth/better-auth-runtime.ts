// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { passkey } from '@better-auth/passkey';
import { APIError, betterAuth } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { twoFactor } from 'better-auth/plugins/two-factor';
import pg from 'pg';

import {
  AUTH_MAX_PASSWORD_LENGTH,
  AUTH_MIN_PASSWORD_LENGTH,
} from '../../../modules/auth/domain/auth-password.constants.js';
import { createBetterAuthPasswordPolicyBeforeHook } from '../../../modules/auth/infrastructure/better-auth-password-policy.middleware.js';
import { buildGenericOAuthPlugin } from '../../../modules/auth/infrastructure/build-generic-oauth-config.js';
import { assignInstallationRoleAfterSignUp } from '../../../modules/auth/infrastructure/instance-user-bootstrap.js';
import {
  existingAccountMail,
  sendAccountMail,
  verificationMail,
} from '../../../modules/auth/infrastructure/mail/account-mails.js';
import { createPasswordResetMailer } from '../../../modules/auth/infrastructure/mail/password-reset-mailer.factory.js';
import { PgInstallationOidcProviderRepository } from '../../../modules/auth/infrastructure/pg-installation-oidc-provider.repository.js';
import { recordConsent } from '../../../modules/auth/infrastructure/record-consent.js';
import {
  requiresConsent,
  requiresEmailVerification,
} from '../../../modules/auth/infrastructure/registration-settings.js';
import {
  loadSignInProtection,
  requiresSecondFactor,
} from '../../../modules/auth/infrastructure/sign-in-protection.js';
import { signInProtection } from '../../../modules/auth/infrastructure/sign-in-protection.plugin.js';
import {
  isSignupPermitted,
  SIGNUP_DISABLED_ERROR_CODE,
} from '../../../modules/auth/infrastructure/signup-policy.js';
import { syncEnvOidcProviders } from '../../../modules/auth/infrastructure/sync-env-oidc-providers.js';
import { recordAuditEvent } from '../audit/audit-log.js';
import { adminOrigin } from './admin-origin.js';
import { assertBetterAuthSecretForRuntime } from './better-auth-secret.js';

const pool = new pg.Pool({
  connectionString: process.env['DATABASE_URL'],
});

assertBetterAuthSecretForRuntime();

const passwordResetMailer = createPasswordResetMailer();

const webOrigin = process.env['WEB_ORIGIN'] ?? 'http://localhost:5173';
const separateAdminOrigin = adminOrigin();

function passkeyRpId(): string {
  try {
    return new URL(webOrigin).hostname;
  } catch {
    return 'localhost';
  }
}

const authSecret = process.env['BETTER_AUTH_SECRET'] ?? 'dev-secret-change-me-32chars-minimum!!';

async function isUserSuspended(userId: string): Promise<boolean> {
  const result = await pool.query<{ suspended: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM installation_user_suspensions s
       WHERE s.user_id = $1
         AND (s.expires_at IS NULL OR s.expires_at > now())
     ) AS suspended`,
    [userId]
  );
  return result.rows[0]?.suspended ?? false;
}

async function buildAuthInstance() {
  await syncEnvOidcProviders(pool);
  const oidcRepo = new PgInstallationOidcProviderRepository(pool);
  const oidcRows = await oidcRepo.listAll();
  const genericOauth = buildGenericOAuthPlugin(oidcRows);
  const verifyEmail = requiresEmailVerification();
  const passwordPolicy = createBetterAuthPasswordPolicyBeforeHook(pool);

  return betterAuth({
    database: pool,
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const body: unknown = ctx.body;
        const accepted =
          typeof body === 'object' && body !== null && 'acceptTerms' in body && body.acceptTerms;
        if (ctx.path === '/sign-up/email' && requiresConsent() && accepted !== true) {
          const refused = APIError.from('BAD_REQUEST', {
            code: 'TERMS_NOT_ACCEPTED',
            message: 'The terms must be accepted',
          });
          if (refused instanceof Error) throw refused;
        }
        await passwordPolicy(ctx);
      }),
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: AUTH_MIN_PASSWORD_LENGTH,
      maxPasswordLength: AUTH_MAX_PASSWORD_LENGTH,
      revokeSessionsOnPasswordReset: true,
      requireEmailVerification: verifyEmail,
      // Whoever resets a password proved access to the mailbox. This also gives an address back to
      // its owner when someone else registered with it and could never confirm it.
      onPasswordReset: async ({ user }) => {
        await pool.query(`UPDATE "user" SET "emailVerified" = true WHERE id = $1`, [user.id]);
      },
      // The sign-up answers the same for a taken address, so the owner learns about it by mail.
      onExistingUserSignUp: ({ user }) => {
        sendAccountMail(existingAccountMail(user.email, webOrigin));
        return Promise.resolve();
      },
      sendResetPassword: ({ user, url }) => {
        void passwordResetMailer.sendPasswordReset({
          to: user.email,
          subject: 'Reset your Docuvate password',
          resetUrl: url,
        });
        return Promise.resolve();
      },
    },
    emailVerification: {
      sendOnSignUp: verifyEmail,
      sendOnSignIn: verifyEmail,
      autoSignInAfterVerification: true,
      sendVerificationEmail: ({ user, url }) => {
        sendAccountMail(verificationMail(user.email, url));
        return Promise.resolve();
      },
    },
    trustedOrigins: [webOrigin, ...(separateAdminOrigin ? [separateAdminOrigin] : [])],
    baseURL: process.env['BETTER_AUTH_URL'] ?? 'http://localhost:3001',
    secret: authSecret,
    // Changing a way to sign in asks for the password instead (sign-in-protection.plugin.ts).
    session: { freshAge: 0 },
    plugins: [
      signInProtection(pool),
      twoFactor({
        issuer: 'Docuvate',
      }),
      passkey({
        rpID: passkeyRpId(),
        rpName: 'Docuvate',
        origin: webOrigin,
      }),
      ...(genericOauth ? [genericOauth] : []),
    ],
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (!(await isSignupPermitted(pool, user.email))) {
              // A distinct code lets the register page say why instead of a generic failure.
              const signupDisabled = APIError.from('FORBIDDEN', {
                code: SIGNUP_DISABLED_ERROR_CODE,
                message: 'Registration is invite-only on this installation',
              });
              if (signupDisabled instanceof Error) {
                throw signupDisabled;
              }
              return false;
            }
          },
          after: async (user, context) => {
            await assignInstallationRoleAfterSignUp(pool, user.id);
            if (context?.path === '/sign-up/email') await recordConsent(pool, user.id);
          },
        },
      },
      session: {
        create: {
          before: async (session, context) => {
            const userId = session.userId;
            if (!userId) {
              return false;
            }
            if (await isUserSuspended(userId)) {
              throw new Error('Account suspended');
            }
            // The password is right here. The two-factor plugin asks for its code afterwards.
            if (context?.path === '/sign-in/email' && requiresSecondFactor()) {
              const { twoFactor: hasCode, passkeys } = await loadSignInProtection(pool, userId);
              if (!hasCode && passkeys > 0) {
                const passkeyRequired = APIError.from('FORBIDDEN', {
                  code: 'PASSKEY_REQUIRED',
                  message: 'This account signs in with a passkey',
                });
                if (passkeyRequired instanceof Error) throw passkeyRequired;
              }
            }
          },
          after: async (session) => {
            await recordAuditEvent(pool, {
              actorId: session.userId,
              actorKind: 'user',
              action: 'auth.sign-in',
              outcome: 'success',
              clientAddress: session.ipAddress ?? null,
            });
          },
        },
      },
    },
  });
}

export type BetterAuthInstance = Awaited<ReturnType<typeof buildAuthInstance>>;

let authInstance: BetterAuthInstance | null = null;
let initPromise: Promise<BetterAuthInstance> | null = null;

export async function initializeAuth(): Promise<BetterAuthInstance> {
  if (authInstance) {
    return authInstance;
  }
  initPromise ??= buildAuthInstance().then((instance) => {
    authInstance = instance;
    return instance;
  });
  return initPromise;
}

export function getAuth(): BetterAuthInstance {
  if (!authInstance) {
    throw new Error(
      'Auth runtime is not initialized. Call initializeAuth() before handling requests.'
    );
  }
  return authInstance;
}

export async function invalidateAuthRuntime(): Promise<BetterAuthInstance> {
  authInstance = null;
  initPromise = null;
  return initializeAuth();
}
