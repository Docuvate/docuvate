// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateAccessTokenRequestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;

  /** `read`: GET routes and read-only MCP tools. `write`: may also change documents. */
  @IsIn(['read', 'write'])
  scope!: 'read' | 'write';

  /** Days until the token stops working; omit for no expiry. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  expiresInDays?: number;

  /** Moment the token stops working, instead of `expiresInDays`. */
  @IsOptional()
  @IsISO8601({ strict: true })
  expiresAt?: string;
}
