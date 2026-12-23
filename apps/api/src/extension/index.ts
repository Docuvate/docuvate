// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Supported import surface for API extensions: `@docuvate/api/extension`.
 *
 * Extensions import core code only from here. Anything not exported here is internal and
 * may change without notice. Additions are fine; renames and removals are breaking and
 * need a matching extension update.
 */

// Authentication and authorization
export * from '../shared/domain/authorization.js';
export { AdminGuard } from '../shared/infrastructure/auth/admin.guard.js';
export {
  type AuthenticatedRequest,
  AuthGuard,
  type AuthSession,
  AuthSubject,
  Session,
} from '../shared/infrastructure/auth/auth.guard.js';
export { actorIdOf } from '../shared/infrastructure/auth/auth.guard.js';
export {
  AuthExtensionHooks,
  type InvitationAcceptedHook,
  type InvitationAcceptedInput,
  type SessionScope,
  type SessionScopeResolver,
} from '../shared/infrastructure/auth/auth-extension-hooks.js';
export { Public } from '../shared/infrastructure/auth/public.decorator.js';

// Removing a person with everything they own (the extension decides who may and whom)
export { deleteUserAccount } from '../modules/admin/application/delete-user-account.js';

// Invitations: create one and send its mail (an extension attaches its own data to the id)
export { deliverUserInvitation } from '../modules/admin/application/send-user-invitation.js';
export {
  USER_INVITATION_REPOSITORY,
  type UserInvitationRepository,
} from '../modules/admin/domain/user-invitation.types.js';
export { PgUserInvitationRepository } from '../modules/admin/infrastructure/pg-user-invitation.repository.js';
export { INSTANCE_ROLE_MEMBER } from '../modules/auth/domain/instance-role.constants.js';
export { createUserInvitationMailer } from '../modules/auth/infrastructure/mail/user-invitation-mailer.factory.js';

// Transactional mail (confirmations, notices) with the instance's SMTP settings
export {
  createTransactionalMailer,
  type TransactionalMail,
  type TransactionalMailer,
} from '../modules/auth/infrastructure/mail/transactional-mailer.js';

// Domain ports: injection tokens and their interfaces
export * from '../shared/domain/ports.js';
export { PG_POOL } from '../shared/infrastructure/database/tokens.js';

// OpenAPI decorators
export {
  ApiDocuvateController,
  ApiDocuvatePublicRoute,
  ApiDocuvateRoute,
  ApiDocuvateTaggedController,
} from '../shared/presentation/swagger/openapi-decorators.js';

// Extension contract
export {
  EXTENSION_MIGRATIONS_TABLE,
  type ExtensionMigrationClass,
} from '../shared/infrastructure/extensions/extension-migrations.js';
