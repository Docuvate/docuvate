// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  EXTRACTION_SCHEMA_FIELD_TYPES,
  EXTRACTION_SCHEMA_ICONS,
  EXTRACTION_SCHEMA_LIMITS,
  type ExtractionSchemaFieldType,
  type ExtractionSchemaIcon,
  SCHEMA_FIELD_ROLES,
  type SchemaFieldRole,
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

  @IsOptional()
  @IsIn([...SCHEMA_FIELD_ROLES, null])
  role?: SchemaFieldRole | null;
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
