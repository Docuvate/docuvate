// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Injectable } from '@nestjs/common';
import * as Minio from 'minio';

import type { ObjectStorage } from '../../domain/ports.js';
import { createMinioClientOptionsFromEnv } from './minio-client.config.js';

/** The bucket Docuvate keeps its files in, for extensions that need more than get, put and delete. */
export function objectStorageBucket(): { client: Minio.Client; bucket: string } {
  return {
    client: new Minio.Client(createMinioClientOptionsFromEnv()),
    bucket: process.env['MINIO_BUCKET'] ?? 'documents',
  };
}

/** The client lists versions but does not say so in its types. */
function isVersionOf(item: unknown, key: string): item is { versionId: string } {
  return (
    typeof item === 'object' &&
    item !== null &&
    'name' in item &&
    item.name === key &&
    'versionId' in item &&
    typeof item.versionId === 'string'
  );
}

@Injectable()
export class MinioObjectStorage implements ObjectStorage {
  private readonly client: Minio.Client;
  private readonly bucket: string;
  private versioned: Promise<boolean> | undefined;

  constructor() {
    ({ client: this.client, bucket: this.bucket } = objectStorageBucket());
  }

  async putObject(key: string, data: Buffer, mimeType: string): Promise<void> {
    await this.client.putObject(this.bucket, key, data, data.length, {
      'Content-Type': mimeType,
    });
  }

  async getObject(key: string): Promise<Buffer> {
    const stream = await this.client.getObject(this.bucket, key);
    const chunks: Buffer[] = [];
    return await new Promise((resolve, reject) => {
      stream.on('data', (chunk: Buffer) => chunks.push(chunk));
      stream.on('end', () => {
        resolve(Buffer.concat(chunks));
      });
      stream.on('error', reject);
    });
  }

  /** In a bucket with versions a plain delete only hides the file, so every version goes. */
  async deleteObject(key: string): Promise<void> {
    if (!(await this.hasVersions())) {
      await this.client.removeObject(this.bucket, key);
      return;
    }
    for (const versionId of await this.versionsOf(key)) {
      await this.client.removeObject(this.bucket, key, { versionId });
    }
  }

  private hasVersions(): Promise<boolean> {
    this.versioned ??= this.client.getBucketVersioning(this.bucket).then(
      // Suspended versioning still leaves the versions from before.
      (config: unknown) => typeof config === 'object' && config !== null && 'Status' in config,
      (error: unknown) => {
        this.versioned = undefined;
        throw error;
      }
    );
    return this.versioned;
  }

  private async versionsOf(key: string): Promise<string[]> {
    const ids: string[] = [];
    const list = this.client.listObjects(this.bucket, key, true, { IncludeVersion: true });
    for await (const item of list) {
      if (isVersionOf(item, key)) ids.push(item.versionId);
    }
    return ids;
  }
}
