// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  SetupLabelRequest,
  SetupLabelsRequest,
  SetupLabelsResultDto,
  SetupOfferDto,
  SetupProposalDto,
  SetupProposalRequest,
  SetupProposalSchemaDto,
  SetupUnsortedDto,
  SetupUnsortedItemDto,
} from '@docuvate/contracts';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class SetupProposalRequestDto implements SetupProposalRequest {
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID('all', { each: true })
  documentIds!: string[];
}

class SetupLabelRequestDto implements SetupLabelRequest {
  @IsString()
  @Matches(/\S/)
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @Matches(/^#[0-9a-f]{6}$/i)
  color?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class SetupLabelsRequestDto implements SetupLabelsRequest {
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => SetupLabelRequestDto)
  labels!: SetupLabelRequestDto[];
}

class SetupProposalSchemaResponseDto implements SetupProposalSchemaDto {
  id!: string;
  label!: string;
  documentIds!: string[];
}

export class SetupProposalResponseDto implements SetupProposalDto {
  labelSet!: string | null;
  folders!: string[];
  schemas!: SetupProposalSchemaResponseDto[];
  unknown!: string[];
}

export class SetupOfferResponseDto implements SetupOfferDto {
  proposal!: SetupProposalResponseDto | null;
}

class SetupLabelResponseDto {
  id!: string;
  name!: string;
}

export class SetupLabelsResponseDto implements SetupLabelsResultDto {
  items!: SetupLabelResponseDto[];
}

class SetupUnsortedKindResponseDto {
  id!: string;
  name!: string;
}

class SetupUnsortedItemResponseDto implements SetupUnsortedItemDto {
  documentId!: string;
  schemaId!: string | null;
  kind!: SetupUnsortedKindResponseDto | null;
  sure!: boolean;
}

export class SetupUnsortedResponseDto implements SetupUnsortedDto {
  items!: SetupUnsortedItemResponseDto[];
}
