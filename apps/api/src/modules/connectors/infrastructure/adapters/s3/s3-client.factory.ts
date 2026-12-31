// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Agent as HttpAgent } from 'node:http';
import { Agent as HttpsAgent } from 'node:https';

import * as Minio from 'minio';

import type { ConnectorConfigurationInput } from '../../../domain/connector.types.js';
import { readConnectorConfigString } from '../shared/connector-config-string.js';
import { assertConnectorUrlAllowed, connectorLookup } from '../shared/connector-network-guard.js';

// Every connection of the client, also to `<bucket>.<endpoint>`, asks this lookup.
const agentOptions = { keepAlive: true, lookup: connectorLookup };
const httpAgent = new HttpAgent(agentOptions);
const httpsAgent = new HttpsAgent(agentOptions);

interface S3ConnectorConfig {
  bucket: string;
  client: Minio.Client;
}

function parseEndpoint(endpointUrl: string): { host: string; port: number; useSSL: boolean } {
  const parsed = new URL(endpointUrl);
  const useSSL = parsed.protocol === 'https:';
  const port = parsed.port ? Number(parsed.port) : useSSL ? 443 : 80;
  return { host: parsed.hostname, port, useSSL };
}

/** Refuses a custom endpoint that points at a blocked network; AWS needs no check. */
export async function assertS3EndpointAllowed(
  credentials: ConnectorConfigurationInput
): Promise<void> {
  const endpoint = readConnectorConfigString(credentials, 'endpoint');
  if (endpoint) {
    await assertConnectorUrlAllowed(endpoint);
  }
}

export function createS3ClientConfig(credentials: ConnectorConfigurationInput): S3ConnectorConfig {
  const bucket = readConnectorConfigString(credentials, 'bucket');
  const region = readConnectorConfigString(credentials, 'region');
  const accessKey = readConnectorConfigString(credentials, 'access_key_id');
  const secretKey = readConnectorConfigString(credentials, 'secret_access_key');
  const endpoint = readConnectorConfigString(credentials, 'endpoint');
  const pathStyle = readConnectorConfigString(credentials, 'path_style').toLowerCase() === 'true';

  let client: Minio.Client;
  if (endpoint) {
    const { host, port, useSSL } = parseEndpoint(endpoint);
    client = new Minio.Client({
      endPoint: host,
      port,
      useSSL,
      accessKey,
      secretKey,
      region,
      pathStyle,
      transportAgent: useSSL ? httpsAgent : httpAgent,
    });
  } else {
    client = new Minio.Client({
      endPoint: 's3.amazonaws.com',
      port: 443,
      useSSL: true,
      accessKey,
      secretKey,
      region,
    });
  }

  return { bucket, client };
}

interface S3SourceTreeNode {
  path: string;
  label: string;
  hasChildren: boolean;
  objectCount: number | null;
}

export async function listS3SourceChildNodes(
  credentials: ConnectorConfigurationInput,
  parentPath: string
): Promise<S3SourceTreeNode[]> {
  await assertS3EndpointAllowed(credentials);
  const { bucket, client } = createS3ClientConfig(credentials);
  const prefix = parentPath.length > 0 && !parentPath.endsWith('/') ? `${parentPath}/` : parentPath;
  const nodes = new Map<string, S3SourceTreeNode>();
  await new Promise<void>((resolve, reject) => {
    const stream = client.listObjects(bucket, prefix, false);
    stream.on('data', (obj) => {
      if (!obj.name) return;
      const relative = obj.name.slice(prefix.length);
      if (!relative) return;
      const slashIndex = relative.indexOf('/');
      if (slashIndex >= 0) {
        const folderName = relative.slice(0, slashIndex);
        const folderPath = `${prefix}${folderName}/`;
        if (!nodes.has(folderPath)) {
          nodes.set(folderPath, {
            path: folderPath,
            label: folderName,
            hasChildren: true,
            objectCount: null,
          });
        }
        return;
      }
      nodes.set(obj.name, {
        path: obj.name,
        label: relative,
        hasChildren: false,
        objectCount: 1,
      });
    });
    stream.on('error', reject);
    stream.on('end', () => {
      resolve();
    });
  });
  return [...nodes.values()].sort((a, b) => a.label.localeCompare(b.label));
}

export async function validateS3BucketAccess(client: Minio.Client, bucket: string): Promise<void> {
  const exists = await client.bucketExists(bucket);
  if (!exists) {
    throw new Error('S3_BUCKET_NOT_FOUND');
  }
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const stream = client.listObjects(bucket, '', true);
    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      stream.removeAllListeners();
      if (err) reject(err);
      else resolve();
    };
    stream.on('data', () => {
      finish();
    });
    stream.on('error', (err: Error) => {
      finish(err);
    });
    stream.on('end', () => {
      finish();
    });
  });
}
