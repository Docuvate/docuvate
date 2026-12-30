// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* What this installation asks of a new account, from the environment. */

/** New accounts must confirm their e-mail address before they can sign in. Needs outgoing mail. */
export function requiresEmailVerification(env: NodeJS.ProcessEnv = process.env): boolean {
  return ['true', '1', 'yes'].includes(
    env['DV_REQUIRE_EMAIL_VERIFICATION']?.trim().toLowerCase() ?? ''
  );
}

export interface LegalLinks {
  termsUrl: string | null;
  privacyUrl: string | null;
}

/** Terms and privacy policy a new account has to agree to; null where the operator has none. */
export function legalLinks(env: NodeJS.ProcessEnv = process.env): LegalLinks {
  const link = (value: string | undefined): string | null => {
    const url = value?.trim() ?? '';
    return url === '' ? null : url;
  };
  return {
    termsUrl: link(env['DOCUVATE_TERMS_URL']),
    privacyUrl: link(env['DOCUVATE_PRIVACY_URL']),
  };
}

export function requiresConsent(env: NodeJS.ProcessEnv = process.env): boolean {
  const { termsUrl, privacyUrl } = legalLinks(env);
  return termsUrl !== null || privacyUrl !== null;
}
