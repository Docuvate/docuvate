// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { randomBytes } from 'node:crypto';

import { Inject, Injectable } from '@nestjs/common';

import { NotFoundError, ValidationError } from '../../../shared/domain/errors.js';
import {
  FOLDER_REPOSITORY,
  type FolderRepository,
  TAXONOMY_REPOSITORY,
  type TaxonomyRepository,
} from '../../../shared/domain/ports.js';
import { IntakeExtensionHooks } from '../../../shared/infrastructure/extensions/intake-extension-hooks.js';
import { UploadDocumentUseCase } from '../../documents/application/upload-document.use-case.js';
import { validateScanFile } from '../domain/scan-file-validation.js';
import {
  SFTP_INGRESS_ACCOUNT_REPOSITORY,
  SFTP_INGRESS_EVENT_REPOSITORY,
  type SftpIngressAccountRepository,
  type SftpIngressEventRepository,
} from '../domain/sftp-ingress.ports.js';
import type {
  SftpIngressAccountEntity,
  SftpIngressEventEntity,
} from '../domain/sftp-ingress.types.js';
import {
  hashSftpIngressPassword,
  verifySftpIngressPassword,
} from '../infrastructure/sftp-ingress-password.codec.js';
import { resolveFolderFromRemotePath } from './resolve-remote-folder.js';

function readMaxBytes(): number {
  const raw = process.env['DOCUVATE_SFTP_INGEST_MAX_BYTES'];
  const parsed = raw ? Number(raw) : 26_214_400;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 26_214_400;
}

function readServerInfo() {
  const host = process.env['DOCUVATE_SFTP_PUBLIC_HOST']?.trim() ?? 'localhost';
  const port = Number(process.env['DOCUVATE_SFTP_PUBLIC_PORT'] ?? 2222);
  const fingerprintRaw = process.env['DOCUVATE_SFTP_HOST_KEY_FINGERPRINT']?.trim() ?? '';
  const fingerprint = fingerprintRaw.length > 0 ? fingerprintRaw : null;
  return { host, port: Number.isFinite(port) ? port : 2222, hostKeyFingerprintSha256: fingerprint };
}

function generatePassword(): string {
  return randomBytes(18).toString('base64url');
}

/** Random, so a username reveals nothing about its tenant. */
function generateUsername(): string {
  return `scan-${randomBytes(5).toString('hex')}`;
}

/**
 * Hosted (multi-tenant) installations share one SFTP namespace across tenants. There a chosen
 * username always gets a random suffix, so creating an account never reveals which names other
 * tenants use.
 */
function sharedUsernameNamespace(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = env['DOCUVATE_MULTI_TENANT']?.trim().toLowerCase();
  return raw === '1' || raw === 'true' || raw === 'yes';
}

function readDailyFileLimit(env: NodeJS.ProcessEnv = process.env): number {
  const raw = Number(env['DOCUVATE_SFTP_MAX_FILES_PER_DAY'] ?? 1000);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 1000;
}

@Injectable()
export class GetSftpIngressServerInfoUseCase {
  execute() {
    return readServerInfo();
  }
}

@Injectable()
export class ListSftpIngressAccountsUseCase {
  constructor(
    @Inject(SFTP_INGRESS_ACCOUNT_REPOSITORY) private readonly accounts: SftpIngressAccountRepository
  ) {}

  execute(userId: string): Promise<SftpIngressAccountEntity[]> {
    return this.accounts.listForUser(userId);
  }
}

@Injectable()
export class ListSftpIngressEventsUseCase {
  constructor(
    @Inject(SFTP_INGRESS_ACCOUNT_REPOSITORY)
    private readonly accounts: SftpIngressAccountRepository,
    @Inject(SFTP_INGRESS_EVENT_REPOSITORY) private readonly events: SftpIngressEventRepository
  ) {}

  async execute(userId: string, accountId: string, limit = 20): Promise<SftpIngressEventEntity[]> {
    const account = await this.accounts.findByIdForUser(accountId, userId);
    if (!account) throw new NotFoundError('SftpIngressAccount');
    return this.events.listForAccount(accountId, userId, Math.min(Math.max(limit, 1), 100));
  }
}

interface CreateSftpIngressAccountResult {
  account: SftpIngressAccountEntity;
  passwordPlain: string | null;
  server: ReturnType<typeof readServerInfo>;
}

@Injectable()
export class CreateSftpIngressAccountUseCase {
  constructor(
    @Inject(SFTP_INGRESS_ACCOUNT_REPOSITORY)
    private readonly accounts: SftpIngressAccountRepository,
    @Inject(FOLDER_REPOSITORY) private readonly folders: FolderRepository,
    @Inject(TAXONOMY_REPOSITORY) private readonly taxonomy: TaxonomyRepository
  ) {}

  async execute(
    userId: string,
    input: {
      displayName: string;
      username?: string;
      passwordPlain?: string | null;
      sshPublicKey?: string | null;
      folderId?: string | null;
      labelIds?: string[];
      mapSubfolders?: boolean;
    }
  ): Promise<CreateSftpIngressAccountResult> {
    const displayName = input.displayName.trim();
    if (!displayName) {
      throw new ValidationError('sftpIngress.errors.displayNameRequired');
    }
    const username = await this.allocateUsername(
      input.username?.trim() ? input.username.trim().toLowerCase() : null
    );
    if (!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(username)) {
      throw new ValidationError('sftpIngress.errors.usernameInvalid');
    }
    const folderIdRaw = input.folderId?.trim() ?? '';
    const folderId = folderIdRaw.length > 0 ? folderIdRaw : null;
    if (folderId) {
      const folder = await this.folders.findByIdForUser(folderId, userId);
      if (!folder) throw new NotFoundError('Folder');
    }
    const labelIds = input.labelIds ?? [];
    for (const tagId of labelIds) {
      const tag = await this.taxonomy.findTagByIdForUser(tagId, userId);
      if (!tag) throw new NotFoundError('Tag');
    }
    const passwordPlain = input.passwordPlain ?? generatePassword();
    if (passwordPlain && passwordPlain.length < 16) {
      throw new ValidationError('sftpIngress.errors.passwordTooShort');
    }
    const sshPublicKeyRaw = input.sshPublicKey?.trim() ?? '';
    const sshPublicKey = sshPublicKeyRaw.length > 0 ? sshPublicKeyRaw : null;
    if (!passwordPlain && !sshPublicKey) {
      throw new ValidationError('sftpIngress.errors.authRequired');
    }
    const passwordHash = passwordPlain ? await hashSftpIngressPassword(passwordPlain) : null;
    const account = await this.accounts.create({
      userId,
      displayName,
      username,
      passwordPlain: null,
      sshPublicKey,
      folderId,
      labelIds,
      mapSubfolders: Boolean(input.mapSubfolders),
      passwordHash,
    });
    return {
      account,
      passwordPlain: passwordPlain.length > 0 ? passwordPlain : null,
      server: readServerInfo(),
    };
  }

  private async allocateUsername(preferred: string | null): Promise<string> {
    if (preferred && sharedUsernameNamespace()) {
      const base = preferred.slice(0, 54);
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidate = `${base}-${randomBytes(3).toString('hex')}`;
        if (!(await this.accounts.findActiveByUsername(candidate))) {
          return candidate;
        }
      }
      throw new ValidationError('sftpIngress.errors.usernameTaken');
    }
    if (preferred) {
      const existing = await this.accounts.findActiveByUsername(preferred);
      if (existing) {
        throw new ValidationError('sftpIngress.errors.usernameTaken');
      }
      return preferred;
    }
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = generateUsername();
      const existing = await this.accounts.findActiveByUsername(candidate);
      if (!existing) {
        return candidate;
      }
    }
    throw new ValidationError('sftpIngress.errors.usernameTaken');
  }
}

@Injectable()
export class RevokeSftpIngressAccountUseCase {
  constructor(
    @Inject(SFTP_INGRESS_ACCOUNT_REPOSITORY) private readonly accounts: SftpIngressAccountRepository
  ) {}

  async execute(userId: string, accountId: string): Promise<void> {
    const ok = await this.accounts.revoke(accountId, userId);
    if (!ok) throw new NotFoundError('SftpIngressAccount');
  }
}

@Injectable()
export class AuthenticateSftpIngressAccountUseCase {
  constructor(
    @Inject(SFTP_INGRESS_ACCOUNT_REPOSITORY)
    private readonly accounts: SftpIngressAccountRepository,
    private readonly intake: IntakeExtensionHooks
  ) {}

  async execute(input: {
    username: string;
    password?: string;
    publicKey?: string;
  }): Promise<SftpIngressAccountEntity> {
    const account = await this.verify(input);
    // Turned away at the door, the scanner reports it and nobody takes the scan for delivered.
    const waiting = await this.intake.paused(account.userId);
    if (waiting) throw new ValidationError(waiting);
    return account;
  }

  private async verify(input: {
    username: string;
    password?: string;
    publicKey?: string;
  }): Promise<SftpIngressAccountEntity> {
    try {
      const account = await this.accounts.findActiveByUsername(input.username);
      if (!account) {
        throw new ValidationError('sftpIngress.errors.authFailed');
      }
      if (input.publicKey?.trim()) {
        const normalized = input.publicKey.trim();
        if (account.sshPublicKey?.trim() === normalized) {
          return account;
        }
      }
      if (input.password && account.passwordHash) {
        const ok = await verifySftpIngressPassword(input.password, account.passwordHash);
        if (ok) {
          return account;
        }
      }
      throw new ValidationError('sftpIngress.errors.authFailed');
    } catch (err) {
      if (err instanceof ValidationError) {
        throw err;
      }
      throw new ValidationError('sftpIngress.errors.authFailed');
    }
  }
}

@Injectable()
export class ResolveSftpIngressAccountUseCase {
  constructor(
    @Inject(SFTP_INGRESS_ACCOUNT_REPOSITORY) private readonly accounts: SftpIngressAccountRepository
  ) {}

  async execute(username: string): Promise<SftpIngressAccountEntity> {
    const account = await this.accounts.findActiveByUsername(username);
    if (!account) throw new ValidationError('sftpIngress.errors.accountNotFound');
    return account;
  }
}

@Injectable()
export class IngestSftpScanUseCase {
  constructor(
    @Inject(SFTP_INGRESS_ACCOUNT_REPOSITORY)
    private readonly accounts: SftpIngressAccountRepository,
    @Inject(SFTP_INGRESS_EVENT_REPOSITORY) private readonly events: SftpIngressEventRepository,
    @Inject(FOLDER_REPOSITORY) private readonly folders: FolderRepository,
    @Inject(TAXONOMY_REPOSITORY) private readonly taxonomy: TaxonomyRepository,
    private readonly uploadDocument: UploadDocumentUseCase,
    private readonly intake: IntakeExtensionHooks
  ) {}

  async execute(input: {
    accountId: string;
    filename: string;
    remotePath: string | null;
    buffer: Buffer;
  }): Promise<{ documentId: string | null; event: SftpIngressEventEntity }> {
    const active = await this.accounts.findActiveById(input.accountId);
    if (!active) {
      throw new ValidationError('sftpIngress.errors.accountNotFound');
    }
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if ((await this.events.countForAccountSince(active.id, since)) >= readDailyFileLimit()) {
      // Per-account fair use: one tenant's runaway scanner cannot flood the shared pipeline.
      const event = await this.events.create({
        accountId: active.id,
        userId: active.userId,
        filename: input.filename,
        remotePath: input.remotePath,
        status: 'rejected',
        reasonKey: 'sftpIngress.errors.dailyLimit',
      });
      return { documentId: null, event };
    }
    const maxBytes = readMaxBytes();
    const validation = validateScanFile(input.filename, input.buffer, maxBytes);
    if (!validation.ok) {
      const event = await this.events.create({
        accountId: active.id,
        userId: active.userId,
        filename: input.filename,
        remotePath: input.remotePath,
        status: 'rejected',
        reasonKey: validation.reasonKey,
      });
      return { documentId: null, event };
    }
    const folders = await this.folders.listForUser(active.userId);
    const folderId = resolveFolderFromRemotePath(
      folders,
      active.folderId,
      input.remotePath ?? validation.filename,
      active.mapSubfolders
    );
    const tagIds: string[] = [];
    for (const tagId of active.labelIds) {
      const tag = await this.taxonomy.findTagByIdForUser(tagId, active.userId);
      if (tag) tagIds.push(tag.id);
    }
    try {
      const doc = await this.uploadDocument.execute({
        userId: active.userId,
        filename: validation.filename,
        mimeType: validation.mimeType,
        buffer: input.buffer,
        folderId,
        tagIds: tagIds.length ? tagIds : undefined,
        ingestSource: 'scanner_sftp',
        connected: true,
      });
      const event = await this.events.create({
        accountId: active.id,
        userId: active.userId,
        filename: validation.filename,
        remotePath: input.remotePath,
        status: 'processed',
        documentId: doc.id,
      });
      return { documentId: doc.id, event };
    } catch (err: unknown) {
      const reasonKey =
        err instanceof ValidationError
          ? err.message
          : ((await this.intake.paused(active.userId)) ?? 'sftpIngress.errors.processingFailed');
      const event = await this.events.create({
        accountId: active.id,
        userId: active.userId,
        filename: validation.filename,
        remotePath: input.remotePath,
        status: 'rejected',
        reasonKey,
      });
      return { documentId: null, event };
    }
  }
}
