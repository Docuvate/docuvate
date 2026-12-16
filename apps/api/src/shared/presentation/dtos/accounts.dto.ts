// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RenameAccountRequestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;
}

export class InviteAccountMemberRequestDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsIn(['admin', 'member'])
  role?: 'admin' | 'member';
}

export class SetAccountMemberRoleRequestDto {
  @IsIn(['admin', 'member'])
  role!: 'admin' | 'member';
}

export class CreateWorkspaceInvitationRequestDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;
}
