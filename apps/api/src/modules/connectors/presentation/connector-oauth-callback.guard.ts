// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { CanActivate, Injectable } from '@nestjs/common';

/** OAuth provider redirect. The use case checks the signed state against the signed-in person. */
@Injectable()
export class ConnectorOAuthCallbackGuard implements CanActivate {
  canActivate(): boolean {
    return true;
  }
}
