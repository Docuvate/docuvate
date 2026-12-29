// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  ExtractionEngineInfo,
  UpdateUserSettingsRequest,
  UserSettingsDto,
} from '@docuvate/contracts';
import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  ValidateIf,
} from 'class-validator';

import {
  CONNECTOR_SIDES,
  type ConnectorSide,
  DOCUMENTS_VIEWS,
  type DocumentsView,
  LIST_VIEWS,
  type ListView,
  THEME_PREFERENCES,
  UI_LOCALES,
} from '../../../modules/settings/domain/ui-preferences.js';

export class UpdateUserSettingsRequestDto implements UpdateUserSettingsRequest {
  @IsOptional()
  @IsString()
  preferredExtractorEngine?: string;

  @IsOptional()
  @IsBoolean()
  useArenaWinnerAsDefault?: boolean;

  @IsOptional()
  @IsBoolean()
  fieldExtractionConfidenceGateEnabled?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fieldExtractionRequiredLabelIds?: string[];

  @IsOptional()
  @IsBoolean()
  advancedFeaturesEnabled?: boolean;

  @IsOptional()
  @IsIn(THEME_PREFERENCES)
  themePreference?: (typeof THEME_PREFERENCES)[number];

  @IsOptional()
  @ValidateIf((_obj, value) => value !== null)
  @IsIn(UI_LOCALES)
  locale?: (typeof UI_LOCALES)[number] | null;

  @IsOptional()
  @IsIn(DOCUMENTS_VIEWS)
  documentsView?: DocumentsView;

  @IsOptional()
  @IsIn(LIST_VIEWS)
  labelsView?: ListView;

  @IsOptional()
  @IsIn(LIST_VIEWS)
  schemasView?: ListView;

  @IsOptional()
  @IsIn(LIST_VIEWS)
  connectorsView?: ListView;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(CONNECTOR_SIDES, { each: true })
  connectorSides?: ConnectorSide[];

  @IsOptional()
  @IsBoolean()
  setupSeen?: boolean;
}

export class VersionResponseDto {
  @ApiProperty({ example: '0.1.0' })
  version!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Commit the image was built from; null for own builds.',
  })
  revision!: string | null;
}

export class UserSettingsResponseDto implements UserSettingsDto {
  preferredExtractorEngine!: string;
  advancedFeaturesEnabled?: boolean;
  useArenaWinnerAsDefault!: boolean;
  arenaWinnerEngine?: string | null;
  fieldExtractionConfidenceGateEnabled?: boolean;
  fieldExtractionRequiredLabelIds?: string[];
  themePreference?: (typeof THEME_PREFERENCES)[number];
  locale?: (typeof UI_LOCALES)[number] | null;
  documentsView?: DocumentsView | null;
  labelsView?: ListView | null;
  schemasView?: ListView | null;
  connectorsView?: ListView | null;
  connectorSides?: ConnectorSide[] | null;
  setupSeen?: boolean;
}

export class ExtractionEngineListResponseDto {
  engines!: ExtractionEngineInfo[];
}
