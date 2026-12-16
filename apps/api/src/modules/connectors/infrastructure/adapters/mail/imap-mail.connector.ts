// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { recordFromUnknown } from '../../../../../shared/domain/row-parse.js';
import type { ConnectorPlugin } from '../../../domain/connector.ports.js';
import type {
  ConnectorConfigurationInput,
  ConnectorValidationResult,
} from '../../../domain/connector.types.js';
import {
  CONNECTOR_TARGET_NOT_ALLOWED_KEY,
  ConnectorTargetBlockedError,
} from '../shared/connector-network-guard.js';
import { remoteValidationFailed } from '../shared/validation-message.js';
import { parseImapSettings } from './imap-mail.config.js';
import {
  ImapSettingsInvalidError,
  openImapRuntime,
  probeImapMailbox,
} from './imap-mail.runtime.js';

/** Error key for a failed IMAP login or connection; never includes server text or the password. */
export function imapFailureKey(error: unknown): string {
  if (error instanceof ConnectorTargetBlockedError) return CONNECTOR_TARGET_NOT_ALLOWED_KEY;
  if (error instanceof ImapSettingsInvalidError) return 'connectors.errors.missingRequiredField';
  const e = recordFromUnknown(error);
  if (e?.authenticationFailed === true) return 'connectors.errors.imapAuthFailed';
  if (e?.code === 'NONEXISTENT' || e?.mailboxMissing === true) {
    return 'connectors.errors.imapFolderMissing';
  }
  return 'connectors.errors.imapUnreachable';
}

export class ImapMailConnector implements ConnectorPlugin {
  readonly descriptor = {
    id: 'imap' as const,
    categoryId: 'mail' as const,
    labelKey: 'connectors.plugins.imap.label',
    descriptionKey: 'connectors.plugins.imap.description',
    capabilities: ['source' as const],
    tier: 'oss' as const,
  };

  authDescriptor() {
    return {
      strategy: 'basic' as const,
      fields: [
        {
          key: 'host',
          labelKey: 'connectors.auth.fields.host',
          type: 'text' as const,
          required: true,
          placeholderKey: 'connectors.plugins.imap.hostPlaceholder',
        },
        {
          key: 'port',
          labelKey: 'connectors.auth.fields.port',
          type: 'text' as const,
          required: true,
          placeholderKey: 'connectors.plugins.imap.portPlaceholder',
        },
        {
          key: 'security',
          labelKey: 'connectors.auth.fields.security',
          type: 'text' as const,
          required: true,
          placeholderKey: 'connectors.plugins.imap.securityPlaceholder',
          helpKey: 'connectors.plugins.imap.securityHelp',
        },
        {
          key: 'username',
          labelKey: 'connectors.auth.fields.username',
          type: 'text' as const,
          required: true,
        },
        {
          key: 'password',
          labelKey: 'connectors.auth.fields.password',
          type: 'password' as const,
          required: true,
          secret: true,
          helpKey: 'connectors.plugins.imap.passwordHelp',
        },
        {
          key: 'folder',
          labelKey: 'connectors.auth.fields.mailFolder',
          type: 'text' as const,
          required: false,
          placeholderKey: 'connectors.plugins.imap.folderPlaceholder',
        },
        {
          key: 'import_since',
          labelKey: 'connectors.auth.fields.importSince',
          type: 'text' as const,
          required: false,
          placeholderKey: 'connectors.plugins.imap.importSincePlaceholder',
          helpKey: 'connectors.plugins.imap.importSinceHelp',
        },
        {
          key: 'target_folder_id',
          labelKey: 'connectors.auth.fields.targetFolderId',
          type: 'text' as const,
          required: false,
        },
        {
          key: 'label_ids',
          labelKey: 'connectors.auth.fields.labelIds',
          type: 'text' as const,
          required: false,
          helpKey: 'connectors.plugins.sftpFetch.labelIdsHelp',
        },
      ],
    };
  }

  openRuntime(credentials: ConnectorConfigurationInput) {
    return openImapRuntime(credentials);
  }

  async validateConfiguration(
    input: ConnectorConfigurationInput
  ): Promise<ConnectorValidationResult> {
    const parsed = parseImapSettings(input);
    if (!parsed.ok) return remoteValidationFailed('connectors.errors.missingRequiredField');
    try {
      await probeImapMailbox(input);
      return { ok: true };
    } catch (error) {
      return remoteValidationFailed(imapFailureKey(error));
    }
  }
}
