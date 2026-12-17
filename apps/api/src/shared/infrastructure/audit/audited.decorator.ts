// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { SetMetadata } from '@nestjs/common';

export const AUDITED_ACTION_KEY = 'docuvate:audited-action';

export interface AuditedOptions {
  action: string;
  /** Kind of object the route acts on, e.g. `user`; its id is taken from the route parameters. */
  targetType?: string;
}

/**
 * Records the call in the audit log. Routes guarded by AdminGuard are audited without this
 * decorator (every change, and every denied attempt); use it to name the action or to audit
 * other security-relevant routes such as access tokens.
 */
export const Audited = (options: AuditedOptions) => SetMetadata(AUDITED_ACTION_KEY, options);
