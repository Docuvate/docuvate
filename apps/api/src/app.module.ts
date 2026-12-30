// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';

import { AdminModule } from './modules/admin/admin.module.js';
import { ApiAccessModule } from './modules/api-access/api-access.module.js';
import { AuthInvitationsModule } from './modules/auth/auth-invitations.module.js';
import { AccountModule } from './modules/account/account.module.js';
import { AuthPublicModule } from './modules/auth/auth-public.module.js';
import { AutomationsModule } from './modules/automations/automations.module.js';
import { ConnectorsModule } from './modules/connectors/connectors.module.js';
import { DocumentPipelineModule } from './modules/document-pipeline/document-pipeline.module.js';
import { DocumentRegionsModule } from './modules/document-regions/document-regions.module.js';
import { DocumentsModule } from './modules/documents/documents.module.js';
import { DuplicatesModule } from './modules/duplicates/duplicates.module.js';
import { ExactFactsModule } from './modules/exact-facts/exact-facts.module.js';
import { ExtractionSchemasModule } from './modules/extraction-schemas/extraction-schemas.module.js';
import { FeatureFlagsModule } from './modules/feature-flags/feature-flags.module.js';
import { FoldersModule } from './modules/folders/folders.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { LabelsModule } from './modules/labels/labels.module.js';
import { MlPipelineModule } from './modules/ml-pipeline/ml-pipeline.module.js';
import { ModelRegistryModule } from './modules/model-registry/model-registry.module.js';
import { OpenapiModule } from './modules/openapi/openapi.module.js';
import { FieldModelTrialModule } from './modules/recognized-fields/field-model-trial.module.js';
import { RecognizedFieldsModule } from './modules/recognized-fields/recognized-fields.module.js';
import { SearchModule } from './modules/search/search.module.js';
import { SettingsModule } from './modules/settings/settings.module.js';
import { SetupModule } from './modules/setup/setup.module.js';
import { SftpIngressModule } from './modules/sftp-ingress/sftp-ingress.module.js';
import { TaxonomyModule } from './modules/taxonomy/taxonomy.module.js';
import { WorkspaceModule } from './modules/workspace/workspace.module.js';
import { OpenapiInfrastructureModule } from './openapi/openapi.module.js';
import { AuditModule } from './shared/infrastructure/audit/audit.module.js';
import { AuthModule } from './shared/infrastructure/auth/auth.module.js';
import { AuthorizationModule } from './shared/infrastructure/authorization/authorization.module.js';
import { DatabaseModule } from './shared/infrastructure/database/database.module.js';
import { ExtensionHostModule } from './shared/infrastructure/extensions/extension-host.module.js';
import { TenantContextInterceptor } from './shared/infrastructure/tenant-context.js';
@Module({
  imports: [
    ExtensionHostModule.register(),
    OpenapiInfrastructureModule,
    DatabaseModule,
    AuditModule,
    AuthModule,
    AuthorizationModule,
    OpenapiModule,
    HealthModule,
    DocumentsModule,
    DocumentRegionsModule,
    TaxonomyModule,
    LabelsModule,
    FoldersModule,
    DuplicatesModule,
    ExactFactsModule,
    FeatureFlagsModule,
    SettingsModule,
    RecognizedFieldsModule,
    MlPipelineModule,
    FieldModelTrialModule,
    ExtractionSchemasModule,
    DocumentPipelineModule,
    ConnectorsModule,
    ModelRegistryModule,
    AuthPublicModule,
    AccountModule,
    SearchModule,
    AdminModule,
    AuthInvitationsModule,
    WorkspaceModule,
    SetupModule,
    SftpIngressModule,
    AutomationsModule,
    ApiAccessModule,
  ],
  providers: [{ provide: APP_INTERCEPTOR, useClass: TenantContextInterceptor }],
})
// Nest requires a module class token; this module has no instance state.
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- Nest @Module() host
export class AppModule {}
