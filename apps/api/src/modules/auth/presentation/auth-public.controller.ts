// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type pg from 'pg';

import { Public } from '../../../shared/infrastructure/auth/public.decorator.js';
import { PG_POOL } from '../../../shared/infrastructure/database/tokens.js';
import { AuthSignInOptionsResponseDto } from '../../../shared/presentation/dtos/auth-sign-in.dto.js';
import { PasswordPolicyResponseDto } from '../../../shared/presentation/dtos/password-policy.dto.js';
import { ApiDocuvatePublicRoute } from '../../../shared/presentation/swagger/openapi-decorators.js';
import { GetAuthSignInOptionsUseCase } from '../application/get-auth-sign-in-options.use-case.js';
import { GetPasswordPolicyUseCase } from '../application/get-password-policy.use-case.js';
import { VerifyPasswordResetTokenUseCase } from '../application/verify-password-reset-token.use-case.js';
import {
  type LegalLinks,
  legalLinks,
  requiresEmailVerification,
} from '../infrastructure/registration-settings.js';
import { hasAnyUser, isSignupPermitted } from '../infrastructure/signup-policy.js';
import {
  VerifyPasswordResetTokenQueryDto,
  VerifyPasswordResetTokenResponseDto,
} from './dtos/verify-password-reset-token.dto.js';

@Controller('auth')
export class AuthPublicController {
  constructor(
    private readonly getPasswordPolicy: GetPasswordPolicyUseCase,
    private readonly getSignInOptions: GetAuthSignInOptionsUseCase
  ) {}

  @Public()
  @Get('password-policy')
  @ApiDocuvatePublicRoute({
    operationId: 'getPasswordPolicy',
    summary: 'Active password rules for sign-up and reset flows',
  })
  async passwordPolicy(): Promise<PasswordPolicyResponseDto> {
    return this.getPasswordPolicy.execute();
  }

  @Public()
  @Get('sign-in-options')
  @ApiDocuvatePublicRoute({
    operationId: 'getAuthSignInOptions',
    summary: 'Passkey, OIDC SSO, and email-change availability for sign-in UI',
  })
  async signInOptions(): Promise<AuthSignInOptionsResponseDto> {
    return this.getSignInOptions.execute();
  }
}

/** Browser-only; excluded from public OpenAPI (see `public-openapi-paths.ts`). */
@ApiExcludeController()
@Controller('auth/password-reset')
export class AuthPasswordResetPublicController {
  constructor(private readonly verifyToken: VerifyPasswordResetTokenUseCase) {}

  @Public()
  @Get('verify')
  @ApiDocuvatePublicRoute({
    operationId: 'verifyPasswordResetToken',
    summary: 'Check whether a password reset token is still valid (does not consume the token)',
  })
  async verify(
    @Query() query: VerifyPasswordResetTokenQueryDto
  ): Promise<VerifyPasswordResetTokenResponseDto> {
    return this.verifyToken.execute(query.token);
  }
}

interface SignUpStatusResponse extends LegalLinks {
  /** Whether the sign-up form can create an account right now. */
  selfRegistration: boolean;
  /** Whether that would be the first account, which becomes the administrator. */
  firstAccount: boolean;
  /** Whether a new account has to confirm its address by mail. */
  emailVerification: boolean;
}

/** Browser-only: lets the sign-in and sign-up pages hide registration when it is closed. */
@ApiExcludeController()
@Controller('auth/sign-up-status')
export class AuthSignUpStatusPublicController {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  @Public()
  @Get()
  async status(): Promise<SignUpStatusResponse> {
    const selfRegistration = await isSignupPermitted(this.pool);
    // While registration is closed, do not tell strangers that nobody has claimed this instance.
    const firstAccount = selfRegistration && !(await hasAnyUser(this.pool));
    return {
      selfRegistration,
      firstAccount,
      emailVerification: requiresEmailVerification(),
      ...legalLinks(),
    };
  }
}
