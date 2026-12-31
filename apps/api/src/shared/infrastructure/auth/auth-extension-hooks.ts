// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Injectable } from '@nestjs/common';
import type pg from 'pg';

import type { DatabaseSession } from '../database/request-database-session.js';

/** The data a request works on, when it differs from the signed-in person's own. */
export interface SessionScope {
  /** Owner key of the data: documents, folders, connectors and so on belong to it. */
  scopeId: string;
  /** Free-form role of the person within that scope; the core never interprets it. */
  role: string;
  /** The person owns the scope although it does not carry their id: its data counts as theirs. */
  owner?: boolean;
  /** Set when the database itself limits what this person reaches within the scope. */
  database?: DatabaseSession;
}

export interface SessionScopeResolver {
  resolve(userId: string): Promise<SessionScope | null>;
}

export interface InvitationAcceptedInput {
  /** Runs inside the transaction that creates the user; throw to roll everything back. */
  client: pg.PoolClient;
  invitationId: string;
  userId: string;
}

export type InvitationAcceptedHook = (input: InvitationAcceptedInput) => Promise<void>;

/**
 * Seams for extensions (see docs/extensions.md). Without an extension the core behaves
 * unchanged: every person works on their own data.
 */
@Injectable()
export class AuthExtensionHooks {
  private resolver: SessionScopeResolver | null = null;
  private readonly accepted: InvitationAcceptedHook[] = [];

  setSessionScopeResolver(resolver: SessionScopeResolver): void {
    if (this.resolver) {
      throw new Error('A session scope resolver is already registered');
    }
    this.resolver = resolver;
  }

  addInvitationAcceptedHook(hook: InvitationAcceptedHook): void {
    this.accepted.push(hook);
  }

  async resolveScope(userId: string): Promise<SessionScope | null> {
    return this.resolver ? this.resolver.resolve(userId) : null;
  }

  async invitationAccepted(input: InvitationAcceptedInput): Promise<void> {
    for (const hook of this.accepted) {
      await hook(input);
    }
  }
}
