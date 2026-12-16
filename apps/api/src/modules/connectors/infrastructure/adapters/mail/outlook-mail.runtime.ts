// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  parseBoolean,
  parseNumber,
  parseString,
  recordFromUnknown,
} from '../../../../../shared/domain/row-parse.js';
import type { ConnectorConfigurationInput } from '../../../domain/connector.types.js';
import type {
  ConnectorRuntimePorts,
  ConnectorSourcePort,
} from '../../../domain/connector-runtime.ports.js';
import type {
  ConnectorImportableItem,
  ConnectorImportedBlob,
} from '../../../domain/connector-runtime.types.js';
import { readConnectorConfigString } from '../shared/connector-config-string.js';
import { connectorFetch } from '../shared/connector-http.js';

const API = 'https://graph.microsoft.com/v1.0/me';
const REF_SEPARATOR = '|';

function rows(value: unknown): Record<string, unknown>[] {
  const list = recordFromUnknown(value)?.value;
  return Array.isArray(list) ? list.map(recordFromUnknown).filter((r) => r !== null) : [];
}

export function openOutlookRuntime(
  credentials: ConnectorConfigurationInput
): ConnectorRuntimePorts {
  const accessToken = readConnectorConfigString(credentials, 'access_token');
  const headers = { Authorization: `Bearer ${accessToken}` };
  const folder = readConnectorConfigString(credentials, 'folder') || 'inbox';

  async function getJson(url: string, failure: string): Promise<unknown> {
    const response = await connectorFetch(url, { headers });
    if (!response.ok) throw new Error(failure);
    return response.json();
  }

  const source: ConnectorSourcePort = {
    async listImportables({ limit, since, after }) {
      const fromMs = Math.max(after ? Date.parse(after) || 0 : 0, since?.getTime() ?? 0);
      const filter = [
        'hasAttachments eq true',
        ...(fromMs > 0 ? [`receivedDateTime gt ${new Date(fromMs).toISOString()}`] : []),
      ].join(' and ');
      const url =
        `${API}/mailFolders/${encodeURIComponent(folder)}/messages?$top=${String(Math.min(limit, 50))}` +
        `&$filter=${encodeURIComponent(filter)}&$orderby=receivedDateTime asc&$select=id,subject,receivedDateTime`;
      const items: ConnectorImportableItem[] = [];
      for (const message of rows(await getJson(url, 'OUTLOOK_LIST_FAILED'))) {
        const id = parseString(message.id);
        const cursor = parseString(message.receivedDateTime);
        if (!id || !cursor) continue;
        const attachments = rows(
          await getJson(
            `${API}/messages/${id}/attachments?$select=id,name,contentType,size,isInline`,
            'OUTLOOK_ATTACHMENTS_FAILED'
          )
        ).filter(
          (a) =>
            parseString(a['@odata.type']) === '#microsoft.graph.fileAttachment' &&
            !parseBoolean(a.isInline)
        );
        if (attachments.length === 0) {
          items.push({
            ref: `${id}${REF_SEPARATOR}`,
            title: parseString(message.subject),
            mimeType: null,
            sizeBytes: null,
            cursor,
            cursorOnly: true,
          });
        }
        for (const attachment of attachments) {
          items.push({
            ref: [id, parseString(attachment.id)].join(REF_SEPARATOR),
            title: parseString(attachment.name) || parseString(message.subject),
            mimeType: parseString(attachment.contentType) || null,
            sizeBytes: attachment.size === undefined ? null : parseNumber(attachment.size, 0),
            cursor,
          });
        }
      }
      return items;
    },

    async fetchImportable(ref: string): Promise<ConnectorImportedBlob> {
      const [messageId, attachmentId] = ref.split(REF_SEPARATOR);
      if (!messageId || !attachmentId) throw new Error('OUTLOOK_REF_INVALID');
      const meta = recordFromUnknown(
        await getJson(
          `${API}/messages/${messageId}/attachments/${attachmentId}?$select=id,name,contentType`,
          'OUTLOOK_ATTACHMENT_FAILED'
        )
      );
      const response = await connectorFetch(
        `${API}/messages/${messageId}/attachments/${attachmentId}/$value`,
        { headers }
      );
      if (!response.ok) throw new Error('OUTLOOK_ATTACHMENT_FAILED');
      return {
        ref,
        filename: parseString(meta?.name) || `${messageId}.bin`,
        mimeType: parseString(meta?.contentType) || 'application/octet-stream',
        buffer: Buffer.from(await response.arrayBuffer()),
      };
    },
  };

  return { source };
}
