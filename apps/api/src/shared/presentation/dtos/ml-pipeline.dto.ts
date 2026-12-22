// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type CreateMlProfileRequest,
  ML_CANDIDATE_MODES,
  ML_FRAMEWORK_PRESETS,
  type MlCandidateMode,
  type MlFieldSuggestionDto,
  type MlFrameworkPreset,
  type MlPipelineStateDto,
  type MlProfileValidationDto,
} from '@docuvate/contracts';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

class MlSlotOverrideDto {
  @ApiProperty()
  @IsString()
  @MaxLength(64)
  slotId!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(64)
  implementationId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  artifactId?: string;
}

export class CreateMlProfileRequestDto implements CreateMlProfileRequest {
  @ApiProperty({ enum: ML_FRAMEWORK_PRESETS })
  @IsIn(ML_FRAMEWORK_PRESETS)
  preset!: MlFrameworkPreset;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  artifactId?: string;

  @ApiPropertyOptional({ type: [MlSlotOverrideDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MlSlotOverrideDto)
  overrides?: MlSlotOverrideDto[];
}

export class ActivateMlProfileRequestDto {
  @ApiProperty({ description: '0 activates the built-in Legacy preset' })
  @IsInt()
  @Min(0)
  revision!: number;

  @ApiProperty()
  @IsInt()
  @Min(0)
  expectedStateVersion!: number;
}

export class SetMlCandidateRequestDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  revision?: number;

  @ApiProperty({ enum: ML_CANDIDATE_MODES })
  @IsIn(ML_CANDIDATE_MODES)
  mode!: MlCandidateMode;

  @ApiPropertyOptional({
    description: "Turn the research models on for the administrator's own workspace if needed",
  })
  @IsOptional()
  @IsBoolean()
  enableInOwnWorkspace?: boolean;

  @ApiProperty()
  @IsInt()
  @Min(0)
  expectedStateVersion!: number;
}

export class MlPipelineStateResponseDto implements MlPipelineStateDto {
  @ApiProperty() stateVersion!: number;
  @ApiProperty() activeRevision!: number;
  @ApiProperty({ type: Number, nullable: true }) candidateRevision!: number | null;
  @ApiProperty({ enum: ML_CANDIDATE_MODES }) candidateMode!: MlCandidateMode;
  @ApiProperty() experimentalEnabled!: boolean;
  @ApiProperty() catalogAvailable!: boolean;
  @ApiProperty({ type: 'array', items: { type: 'object' } }) slots!: MlPipelineStateDto['slots'];
  @ApiProperty({ type: 'array', items: { type: 'object' } })
  rankerModels!: MlPipelineStateDto['rankerModels'];
  @ApiProperty({ type: 'array', items: { type: 'object' } })
  brokenArtifacts!: MlPipelineStateDto['brokenArtifacts'];
  @ApiProperty({ type: 'array', items: { type: 'object' } })
  profiles!: MlPipelineStateDto['profiles'];
  @ApiProperty({ type: 'array', items: { type: 'object' } }) runs!: MlPipelineStateDto['runs'];
}

export class MlProfileValidationResponseDto implements MlProfileValidationDto {
  @ApiProperty() revision!: number;
  @ApiProperty({ type: [String] }) errors!: string[];
  @ApiProperty({ type: [String] }) releaseBlockers!: string[];
}

export class MlFieldSuggestionResponseDto implements MlFieldSuggestionDto {
  @ApiProperty() id!: string;
  @ApiProperty() fieldKey!: string;
  @ApiProperty() value!: string;
  @ApiProperty() confidence!: number;
  @ApiProperty() page!: number;
  @ApiProperty({ type: [Number] }) bbox!: [number, number, number, number];
  @ApiProperty() revision!: number;
  @ApiProperty() implementationId!: string;
}
