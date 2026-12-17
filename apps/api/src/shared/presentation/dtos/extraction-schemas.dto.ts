// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  EXTRACTION_SCHEMA_FIELD_TYPES,
  EXTRACTION_SCHEMA_ICONS,
  EXTRACTION_SCHEMA_LIMITS,
  type ExtractionSchemaFieldType,
  type ExtractionSchemaIcon,
} from '@docuvate/contracts';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

class ExtractionSchemaFieldDto {
  @IsString()
  @MaxLength(64)
  key!: string;

  @IsString()
  @MaxLength(EXTRACTION_SCHEMA_LIMITS.nameMax)
  label!: string;

  @IsIn(EXTRACTION_SCHEMA_FIELD_TYPES)
  fieldType!: ExtractionSchemaFieldType;

  @IsBoolean()
  required!: boolean;

  @IsString()
  @MaxLength(EXTRACTION_SCHEMA_LIMITS.descriptionMax)
  description!: string;

  @IsArray()
  @ArrayMaxSize(EXTRACTION_SCHEMA_LIMITS.examplesMax)
  @IsString({ each: true })
  positiveExamples!: string[];

  @IsArray()
  @ArrayMaxSize(EXTRACTION_SCHEMA_LIMITS.examplesMax)
  @IsString({ each: true })
  negativeExamples!: string[];

  @IsBoolean()
  showInFilter!: boolean;
}

class ExtractionSchemaDefinitionDto {
  @IsArray()
  @ArrayMaxSize(EXTRACTION_SCHEMA_LIMITS.fieldsMax)
  @ValidateNested({ each: true })
  @Type(() => ExtractionSchemaFieldDto)
  fields!: ExtractionSchemaFieldDto[];

  @IsArray()
  @IsString({ each: true })
  labelIds!: string[];
}

class SchemaCatalogOriginDto {
  @IsString()
  @Matches(/^[a-z0-9][a-z0-9_-]{1,40}$/)
  id!: string;

  @IsInt()
  @Min(1)
  version!: number;
}

export class CreateExtractionSchemaRequestDto {
  @IsString()
  @MaxLength(EXTRACTION_SCHEMA_LIMITS.nameMax)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(EXTRACTION_SCHEMA_LIMITS.descriptionMax)
  description?: string;

  @IsOptional()
  @IsIn(EXTRACTION_SCHEMA_ICONS)
  icon?: ExtractionSchemaIcon;

  @IsOptional()
  @ValidateNested()
  @Type(() => ExtractionSchemaDefinitionDto)
  draft?: ExtractionSchemaDefinitionDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => SchemaCatalogOriginDto)
  catalog?: SchemaCatalogOriginDto;
}

export class SubmitSchemaRequestDto {
  @IsUUID()
  schemaId!: string;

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

export class ReviewSchemaSubmissionRequestDto {
  @IsIn(['publish', 'reject'])
  decision!: 'publish' | 'reject';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class UpdateExtractionSchemaRequestDto {
  @IsOptional()
  @IsString()
  @MaxLength(EXTRACTION_SCHEMA_LIMITS.nameMax)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(EXTRACTION_SCHEMA_LIMITS.descriptionMax)
  description?: string;

  @IsOptional()
  @IsIn(EXTRACTION_SCHEMA_ICONS)
  icon?: ExtractionSchemaIcon;

  @IsOptional()
  @ValidateNested()
  @Type(() => ExtractionSchemaDefinitionDto)
  draft?: ExtractionSchemaDefinitionDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  catalogVersion?: number;
}

export class PublishExtractionSchemaRequestDto {
  @IsOptional()
  @IsString()
  @MaxLength(EXTRACTION_SCHEMA_LIMITS.noteMax)
  note?: string;
}

export class ActivateExtractionSchemaVersionRequestDto {
  @IsInt()
  @Min(1)
  version!: number;
}

export class DataViewQueryDto {
  @IsOptional()
  @IsIn(['current', 'published'])
  layer?: 'current' | 'published';
}

export class PublishDataRowsRequestDto {
  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  documentIds!: string[];
}
