// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ConnectorPlugin } from '../../../domain/connector.ports.js';
import type {
  ConnectorConfigurationInput,
  ConnectorValidationResult,
} from '../../../domain/connector.types.js';
import { readConnectorConfigString } from '../shared/connector-config-string.js';
import { connectorFetch } from '../shared/connector-http.js';
import { requiredFieldsPresent } from '../shared/required-fields.validation.js';
import { remoteValidationFailed } from '../shared/validation-message.js';
import { mailOAuthConfigured, mailOAuthSetupStatus } from './mail-oauth.config.js';
import { openOutlookRuntime } from './outlook-mail.runtime.js';

export class OutlookMailConnector implements ConnectorPlugin {
  readonly descriptor = {
    id: 'outlook' as const,
    categoryId: 'mail' as const,
    labelKey: 'connectors.plugins.outlook.label',
    descriptionKey: 'connectors.plugins.outlook.description',
    capabilities: ['source' as const],
    tier: 'oss' as const,
  };

  authDescriptor() {
    return {
      strategy: 'oauth2' as const,
      oauth: mailOAuthSetupStatus('outlook'),
      fields: [
        {
          key: 'folder',
          labelKey: 'connectors.auth.fields.mailFolder',
          type: 'text' as const,
          required: false,
          placeholderKey: 'connectors.plugins.outlook.folderPlaceholder',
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
    return openOutlookRuntime(credentials);
  }

  async validateConfiguration(
    input: ConnectorConfigurationInput
  ): Promise<ConnectorValidationResult> {
    if (!mailOAuthConfigured('outlook')) {
      return remoteValidationFailed('connectors.errors.oauthNotConfigured');
    }
    const tokenCheck = requiredFieldsPresent(input, ['access_token']);
    if (!tokenCheck.ok) {
      return remoteValidationFailed('connectors.errors.oauthTokenMissing');
    }
    const accessToken = readConnectorConfigString(input, 'access_token');
    const response = await connectorFetch('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (response.status === 401 || response.status === 403) {
      return remoteValidationFailed('connectors.errors.outlookUnauthorized');
    }
    if (!response.ok) {
      return remoteValidationFailed('connectors.errors.outlookUnreachable');
    }
    return { ok: true };
  }
}
