// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** One security-relevant action (administration, access tokens, sign-ins). */
export interface AuditEventDto {
  id: string;
  occurredAt: string;
  /** Person or service that acted; null when unknown (for example a denied anonymous call). */
  actorId: string | null;
  actorKind: 'user' | 'token' | 'service' | 'system';
  /** Workspace the actor acted in, when it differs from the actor. */
  scopeId: string | null;
  /** Named action (`access-token.create`) or `METHOD /route` for administrator routes. */
  action: string;
  targetType: string | null;
  targetId: string | null;
  outcome: 'success' | 'denied' | 'failed';
  clientAddress: string | null;
}

export interface AuditEventListDto {
  items: AuditEventDto[];
  /** Pass as `before` to load older events; null when there are none. */
  nextBefore: string | null;
}
