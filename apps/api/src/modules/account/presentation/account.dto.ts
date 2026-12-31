// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Proof that the person themselves is asking: the password, or the address if they have none. */
export class ConfirmOwnerDto {
  @IsOptional()
  @IsString()
  @MaxLength(128)
  password?: string;

  @IsOptional()
  @IsString()
  @MaxLength(320)
  email?: string;
}
