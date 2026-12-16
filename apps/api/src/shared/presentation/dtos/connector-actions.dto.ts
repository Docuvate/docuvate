// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class ConnectorInstallationIdParamDto {
  @IsUUID()
  installationId!: string;
}

export class ListConnectorImportablesQueryDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ImportFromConnectorRequestDto {
  @IsString()
  ref!: string;
}

export class ExportToConnectorRequestDto {
  @IsUUID()
  documentId!: string;

  @IsOptional()
  @IsString()
  destinationRef?: string;
}

export class StartMailOAuthRequestDto {
  @IsString()
  displayName!: string;

  @IsOptional()
  @IsString()
  accountHint?: string;

  @IsOptional()
  @IsObject()
  settings?: Record<string, string>;
}

export class MailOAuthAppProviderParamDto {
  @IsIn(['gmail', 'outlook'])
  provider!: 'gmail' | 'outlook';
}

export class SaveMailOAuthAppRequestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  clientId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  clientSecret!: string;
}
