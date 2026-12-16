// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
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

const API = 'https://gmail.googleapis.com/gmail/v1/users/me';
const REF_SEPARATOR = '|';
const MAX_LIST_PAGES = 5;

interface GmailAttachmentPart {
  partId: string;
  filename: string;
  mimeType: string;
  size: number | null;
}

interface GmailMessage {
  id: string;
  internalDate: number;
  subject: string;
  parts: GmailAttachmentPart[];
}

/** Named, downloadable parts of a message payload (an attachment has a filename and an attachment id). */
export function gmailAttachmentParts(payload: unknown): GmailAttachmentPart[] {
  const out: GmailAttachmentPart[] = [];
  const visit = (value: unknown): void => {
    const part = recordFromUnknown(value);
    if (!part) return;
    const body = recordFromUnknown(part.body);
    const filename = parseString(part.filename).trim();
    if (filename && body && parseString(body.attachmentId)) {
      out.push({
        partId: parseString(part.partId),
        filename,
        mimeType: parseString(part.mimeType) || 'application/octet-stream',
        size: body.size === undefined ? null : parseNumber(body.size, 0),
      });
    }
    if (Array.isArray(part.parts)) part.parts.forEach(visit);
  };
  visit(payload);
  return out;
}

function parseMessage(value: unknown): GmailMessage | null {
  const row = recordFromUnknown(value);
  const id = row ? parseString(row.id) : '';
  if (!row || !id) return null;
  const payload = recordFromUnknown(row.payload);
  const headers = Array.isArray(payload?.headers) ? payload.headers : [];
  const subject = headers
    .map((h) => recordFromUnknown(h))
    .find((h) => h && parseString(h.name).toLowerCase() === 'subject');
  return {
    id,
    internalDate: parseNumber(row.internalDate, 0),
    subject: subject ? parseString(subject.value) : '',
    parts: gmailAttachmentParts(row.payload),
  };
}

export function openGmailRuntime(credentials: ConnectorConfigurationInput): ConnectorRuntimePorts {
  const accessToken = readConnectorConfigString(credentials, 'access_token');
  const headers = { Authorization: `Bearer ${accessToken}` };
  const label = readConnectorConfigString(credentials, 'folder');

  async function getJson(url: string, failure: string): Promise<unknown> {
    const response = await connectorFetch(url, { headers });
    if (!response.ok) throw new Error(failure);
    return response.json();
  }

  const source: ConnectorSourcePort = {
    async listImportables({ limit, since, after }) {
      const afterMs = after ? Number(after) : 0;
      const fromMs = Math.max(afterMs, since?.getTime() ?? 0);
      const query = [
        'has:attachment',
        ...(label ? [`label:"${label.replace(/"/g, '')}"`] : []),
        ...(fromMs > 0 ? [`after:${String(Math.floor(fromMs / 1000))}`] : []),
      ];
      const ids: string[] = [];
      let pageToken = '';
      for (let page = 0; page < MAX_LIST_PAGES; page += 1) {
        const url = `${API}/messages?maxResults=100&q=${encodeURIComponent(query.join(' '))}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
        const body = recordFromUnknown(await getJson(url, 'GMAIL_LIST_FAILED'));
        for (const entry of Array.isArray(body?.messages) ? body.messages : []) {
          const id = parseString(recordFromUnknown(entry)?.id);
          if (id) ids.push(id);
        }
        pageToken = parseString(body?.nextPageToken);
        if (!pageToken) break;
      }
      const messages: GmailMessage[] = [];
      for (const id of ids) {
        const message = parseMessage(
          await getJson(`${API}/messages/${id}?format=full`, 'GMAIL_MESSAGE_FAILED')
        );
        if (message && message.internalDate > afterMs) messages.push(message);
      }
      messages.sort((a, b) => a.internalDate - b.internalDate);
      const items: ConnectorImportableItem[] = [];
      for (const message of messages.slice(0, limit)) {
        const cursor = String(message.internalDate);
        if (message.parts.length === 0) {
          items.push({
            ref: `${message.id}${REF_SEPARATOR}`,
            title: message.subject,
            mimeType: null,
            sizeBytes: null,
            cursor,
            cursorOnly: true,
          });
        }
        for (const part of message.parts) {
          items.push({
            ref: [message.id, part.partId].join(REF_SEPARATOR),
            title: part.filename,
            mimeType: part.mimeType,
            sizeBytes: part.size,
            cursor,
          });
        }
      }
      return items;
    },

    async fetchImportable(ref: string): Promise<ConnectorImportedBlob> {
      const [messageId, partId] = ref.split(REF_SEPARATOR);
      if (!messageId || !partId) throw new Error('GMAIL_REF_INVALID');
      const message = recordFromUnknown(
        await getJson(`${API}/messages/${messageId}?format=full`, 'GMAIL_MESSAGE_FAILED')
      );
      // The attachment id changes between requests, so it is read from the fresh message by part id.
      let attachmentId = '';
      let found: GmailAttachmentPart | undefined;
      const walk = (value: unknown): void => {
        const part = recordFromUnknown(value);
        if (!part || found) return;
        const body = recordFromUnknown(part.body);
        if (parseString(part.partId) === partId && body && parseString(body.attachmentId)) {
          attachmentId = parseString(body.attachmentId);
          found = gmailAttachmentParts(part).at(0);
          return;
        }
        if (Array.isArray(part.parts)) part.parts.forEach(walk);
      };
      walk(message?.payload);
      if (!attachmentId || !found) throw new Error('GMAIL_NO_ATTACHMENT');
      const attachment = recordFromUnknown(
        await getJson(
          `${API}/messages/${messageId}/attachments/${attachmentId}`,
          'GMAIL_ATTACHMENT_FAILED'
        )
      );
      const data = parseString(attachment?.data);
      if (!data) throw new Error('GMAIL_ATTACHMENT_EMPTY');
      const part: GmailAttachmentPart = found;
      return {
        ref,
        filename: part.filename,
        mimeType: part.mimeType,
        buffer: Buffer.from(data.replace(/-/g, '+').replace(/_/g, '/'), 'base64'),
      };
    },
  };

  return { source };
}
