// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';

import { SourceConnectorsFeatureGuard } from '../../shared/infrastructure/auth/feature-flag.guard.js';
import { DocumentPipelineModule } from '../document-pipeline/document-pipeline.module.js';
import { DocumentsModule } from '../documents/documents.module.js';
import { DuplicatesModule } from '../duplicates/duplicates.module.js';
import { FeatureFlagsModule } from '../feature-flags/feature-flags.module.js';
import { SearchModule } from '../search/search.module.js';
import { ConnectorRegistry } from './application/connector.registry.js';
import {
  CreateConnectorInstallationUseCase,
  DeleteConnectorInstallationUseCase,
  GetConnectorCatalogUseCase,
  GetConnectorInstallationUseCase,
  GetConnectorPluginUseCase,
  ListConnectorInstallationsUseCase,
  ListConnectorSinksUseCase,
  UpdateConnectorInstallationUseCase,
} from './application/connector.use-cases.js';
import { ConnectorRuntimeResolver } from './application/connector-runtime.resolver.js';
import { ListConnectorSourceNodesUseCase } from './application/connector-source-nodes.use-cases.js';
import {
  ExportToConnectorUseCase,
  ImportFromConnectorUseCase,
  ListConnectorImportablesUseCase,
} from './application/connector-sync.use-cases.js';
import {
  CompleteMailOAuthUseCase,
  StartMailOAuthUseCase,
} from './application/mail-oauth.use-cases.js';
import { MailOAuthAppsService } from './application/mail-oauth-apps.service.js';
import { MailSyncService } from './application/mail-sync.service.js';
import {
  GetPaperlessImportRunUseCase,
  GetPaperlessInstallationUseCase,
  PaperlessImportDryRunUseCase,
  RetryFailedPaperlessImportUseCase,
  StartPaperlessImportUseCase,
  TestPaperlessConnectionUseCase,
  TestPaperlessInstallationConnectionUseCase,
  UpdatePaperlessInstallationUseCase,
} from './application/paperless-import.use-cases.js';
import { SftpFetchSyncService } from './application/sftp-fetch-sync.service.js';
import { CONNECTOR_INSTALLATION_REPOSITORY, CONNECTOR_REGISTRY } from './domain/connector.ports.js';
import { HomeAssistantHomeAutomationConnector } from './infrastructure/adapters/home-assistant/home-assistant-home-automation.connector.js';
import { GmailMailConnector } from './infrastructure/adapters/mail/gmail-mail.connector.js';
import { ImapMailConnector } from './infrastructure/adapters/mail/imap-mail.connector.js';
import { OutlookMailConnector } from './infrastructure/adapters/mail/outlook-mail.connector.js';
import { PaperlessDmsConnector } from './infrastructure/adapters/paperless/paperless-dms.connector.js';
import { PaperlessImportExecutor } from './infrastructure/adapters/paperless/paperless-import.executor.js';
import { PaperlessImportQueueService } from './infrastructure/adapters/paperless/paperless-import.queue.js';
import { PaperlessImportRepository } from './infrastructure/adapters/paperless/paperless-import.repository.js';
import { AmazonS3StorageConnector } from './infrastructure/adapters/s3/amazon-s3-storage.connector.js';
import { SftpFetchConnector } from './infrastructure/adapters/sftp/sftp-fetch.connector.js';
import { PgConnectorInstallationRepository } from './infrastructure/pg-connector-installation.repository.js';
import { PgConnectorSourceScopeRepository } from './infrastructure/pg-connector-source-scope.repository.js';
import { PgConnectorSyncStateRepository } from './infrastructure/pg-connector-sync-state.repository.js';
import { ConnectorOAuthCallbackGuard } from './presentation/connector-oauth-callback.guard.js';
import { ConnectorsController } from './presentation/connectors.controller.js';
import { ConnectorsOAuthController } from './presentation/connectors-oauth.controller.js';
import { PaperlessImportController } from './presentation/paperless-import.controller.js';

const MAIL_CATEGORY = {
  id: 'mail' as const,
  labelKey: 'connectors.categories.mail.label',
  descriptionKey: 'connectors.categories.mail.description',
};

const DMS_CATEGORY = {
  id: 'dms' as const,
  labelKey: 'connectors.categories.dms.label',
  descriptionKey: 'connectors.categories.dms.description',
};

const HOME_AUTOMATION_CATEGORY = {
  id: 'home_automation' as const,
  labelKey: 'connectors.categories.homeAutomation.label',
  descriptionKey: 'connectors.categories.homeAutomation.description',
};

const STORAGE_CATEGORY = {
  id: 'storage' as const,
  labelKey: 'connectors.categories.storage.label',
  descriptionKey: 'connectors.categories.storage.description',
};

const SCANNER_SFTP_CATEGORY = {
  id: 'scanner_sftp' as const,
  labelKey: 'connectors.categories.scannerSftp.label',
  descriptionKey: 'connectors.categories.scannerSftp.description',
};

@Module({
  imports: [
    DocumentsModule,
    DuplicatesModule,
    DocumentPipelineModule,
    SearchModule,
    FeatureFlagsModule,
  ],
  controllers: [ConnectorsController, ConnectorsOAuthController, PaperlessImportController],
  providers: [
    ConnectorRegistry,
    { provide: CONNECTOR_REGISTRY, useExisting: ConnectorRegistry },
    {
      provide: CONNECTOR_INSTALLATION_REPOSITORY,
      useClass: PgConnectorInstallationRepository,
    },
    GetConnectorCatalogUseCase,
    GetConnectorPluginUseCase,
    ListConnectorInstallationsUseCase,
    ListConnectorSinksUseCase,
    PgConnectorSourceScopeRepository,
    CreateConnectorInstallationUseCase,
    GetConnectorInstallationUseCase,
    UpdateConnectorInstallationUseCase,
    DeleteConnectorInstallationUseCase,
    ListConnectorSourceNodesUseCase,
    ConnectorRuntimeResolver,
    ListConnectorImportablesUseCase,
    ImportFromConnectorUseCase,
    ExportToConnectorUseCase,
    SftpFetchSyncService,
    PaperlessImportRepository,
    PaperlessImportExecutor,
    PaperlessImportQueueService,
    TestPaperlessConnectionUseCase,
    TestPaperlessInstallationConnectionUseCase,
    GetPaperlessInstallationUseCase,
    UpdatePaperlessInstallationUseCase,
    PaperlessImportDryRunUseCase,
    StartPaperlessImportUseCase,
    RetryFailedPaperlessImportUseCase,
    GetPaperlessImportRunUseCase,
    StartMailOAuthUseCase,
    CompleteMailOAuthUseCase,
    MailOAuthAppsService,
    MailSyncService,
    PgConnectorSyncStateRepository,
    ConnectorOAuthCallbackGuard,
    SourceConnectorsFeatureGuard,
    {
      provide: 'CONNECTOR_REGISTRY_BOOTSTRAP',
      useFactory: (registry: ConnectorRegistry) => {
        registry.registerCategory(MAIL_CATEGORY);
        registry.registerCategory(DMS_CATEGORY);
        registry.registerCategory(HOME_AUTOMATION_CATEGORY);
        registry.registerCategory(STORAGE_CATEGORY);
        registry.registerCategory(SCANNER_SFTP_CATEGORY);
        registry.registerPlugin(new GmailMailConnector());
        registry.registerPlugin(new OutlookMailConnector());
        registry.registerPlugin(new ImapMailConnector());
        registry.registerPlugin(new PaperlessDmsConnector());
        registry.registerPlugin(new HomeAssistantHomeAutomationConnector());
        registry.registerPlugin(new AmazonS3StorageConnector());
        registry.registerPlugin(new SftpFetchConnector());
        return true;
      },
      inject: [ConnectorRegistry],
    },
  ],
  exports: [ExportToConnectorUseCase, ListConnectorSinksUseCase],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class ConnectorsModule {}
