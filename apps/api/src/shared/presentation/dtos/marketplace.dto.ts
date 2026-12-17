// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  AdoptLabelSetRequest,
  ExtractionSchemaIcon,
  MarketplaceKind,
  ReviewMarketplaceSubmissionRequest,
  SubmitMarketplaceRequest,
} from '@docuvate/contracts';
import { EXTRACTION_SCHEMA_ICONS } from '@docuvate/contracts';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

export class SubmitMarketplaceRequestDto implements SubmitMarketplaceRequest {
  @IsIn(['schema', 'labels'])
  kind!: MarketplaceKind;

  @IsOptional()
  @IsUUID()
  schemaId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @IsUUID('all', { each: true })
  labelIds?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsIn([...EXTRACTION_SCHEMA_ICONS])
  icon?: ExtractionSchemaIcon;

  @IsString()
  @MaxLength(40)
  category!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(80)
  authorName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @IsOptional()
  @IsString()
  @Matches(/^c-[a-z0-9]{8,32}$/)
  replacesEntryId?: string;
}

export class ReviewMarketplaceSubmissionRequestDto implements ReviewMarketplaceSubmissionRequest {
  @IsIn(['publish', 'reject'])
  decision!: 'publish' | 'reject';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class AdoptLabelSetRequestDto implements AdoptLabelSetRequest {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  labels?: string[];
}
