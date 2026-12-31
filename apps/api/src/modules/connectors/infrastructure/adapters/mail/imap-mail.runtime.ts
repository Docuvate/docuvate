// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ImapFlow, type MessageStructureObject } from 'imapflow';

import type { ConnectorConfigurationInput } from '../../../domain/connector.types.js';
import type {
  ConnectorRuntimePorts,
  ConnectorSourcePort,
} from '../../../domain/connector-runtime.ports.js';
import type {
  ConnectorImportableItem,
  ConnectorImportedBlob,
} from '../../../domain/connector-runtime.types.js';
import { assertConnectorHostAllowed, connectorLookup } from '../shared/connector-network-guard.js';
import { type ImapSettings, parseImapSettings } from './imap-mail.config.js';

const MAX_ATTACHMENT_BYTES = 26_214_400;
const REF_SEPARATOR = '|';

export class ImapSettingsInvalidError extends Error {
  constructor(readonly field: string) {
    super(`IMAP setting "${field}" is missing or invalid`);
    this.name = 'ImapSettingsInvalidError';
  }
}

function settingsOrThrow(credentials: ConnectorConfigurationInput): ImapSettings {
  const parsed = parseImapSettings(credentials);
  if (!parsed.ok) throw new ImapSettingsInvalidError(parsed.field);
  return parsed.settings;
}

/** Connects (after the host check), runs `work` with the folder locked read-only, then logs out. */
async function withImapMailbox<T>(
  settings: ImapSettings,
  work: (client: ImapFlow) => Promise<T>
): Promise<T> {
  await assertConnectorHostAllowed(settings.host);
  const client = new ImapFlow({
    host: settings.host,
    port: settings.port,
    secure: settings.security === 'tls',
    doSTARTTLS: settings.security === 'starttls',
    auth: { user: settings.username, pass: settings.password },
    logger: false,
    emitLogs: false,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 60_000,
    // imapflow hands these to net.connect as well, so the lookup also covers STARTTLS.
    tls: { servername: settings.host, minVersion: 'TLSv1.2', ...{ lookup: connectorLookup } },
  });
  // A dropped socket after the work is done must not crash the process.
  client.on('error', () => undefined);
  await client.connect();
  try {
    const lock = await client.getMailboxLock(settings.folder, { readOnly: true });
    try {
      return await work(client);
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => {
      client.close();
    });
  }
}

interface AttachmentPart {
  part: string;
  filename: string;
  mimeType: string;
  size: number | null;
}

/** Parts a person would call attachments: named files, not the message text or inline pictures. */
export function collectAttachmentParts(root: MessageStructureObject | undefined): AttachmentPart[] {
  const out: AttachmentPart[] = [];
  const visit = (node: MessageStructureObject): void => {
    if (node.childNodes?.length) {
      node.childNodes.forEach(visit);
      return;
    }
    const filename = node.dispositionParameters?.filename ?? node.parameters?.name;
    const disposition = node.disposition?.toLowerCase();
    if (!filename || node.type.startsWith('multipart/') || node.type === 'message/rfc822') return;
    if (disposition !== 'attachment' && node.id) return;
    out.push({
      part: node.part ?? '1',
      filename,
      mimeType: node.type,
      size: typeof node.size === 'number' ? node.size : null,
    });
  };
  if (root) visit(root);
  return out;
}

function uidValidityOf(client: ImapFlow): string {
  const mailbox = client.mailbox;
  return mailbox && typeof mailbox === 'object' ? String(mailbox.uidValidity) : '0';
}

export function openImapRuntime(credentials: ConnectorConfigurationInput): ConnectorRuntimePorts {
  const source: ConnectorSourcePort = {
    async listImportables({ limit, since, after }) {
      const settings = settingsOrThrow(credentials);
      const from = since ?? settings.importSince ?? undefined;
      return withImapMailbox(settings, async (client) => {
        const validity = uidValidityOf(client);
        const afterUid = Number(after?.split(REF_SEPARATOR).at(-1) ?? 0);
        const found = await client.search(
          { uid: `${String(afterUid + 1)}:*`, ...(from ? { since: from } : {}) },
          { uid: true }
        );
        // `n:*` always includes the newest message, even when it is older than `n`.
        const uids = (found || []).filter((uid) => uid > afterUid).sort((a, b) => a - b);
        const items: ConnectorImportableItem[] = [];
        for (const chunk of [uids.slice(0, limit)]) {
          if (chunk.length === 0) break;
          for await (const message of client.fetch(
            chunk.join(','),
            { uid: true, bodyStructure: true, envelope: true },
            { uid: true }
          )) {
            const subject = message.envelope?.subject?.trim() ?? '';
            for (const part of collectAttachmentParts(message.bodyStructure)) {
              items.push({
                ref: [validity, message.uid, part.part].join(REF_SEPARATOR),
                title: part.filename || subject,
                mimeType: part.mimeType,
                sizeBytes: part.size,
                cursor: [validity, String(message.uid)].join(REF_SEPARATOR),
              });
            }
          }
        }
        // Messages without attachments still move the cursor on, through the last UID of the batch.
        const lastUid = uids.slice(0, limit).at(-1);
        if (
          lastUid !== undefined &&
          !items.some((i) => i.cursor?.endsWith(`|${String(lastUid)}`))
        ) {
          items.push({
            ref: [validity, lastUid, ''].join(REF_SEPARATOR),
            title: '',
            mimeType: null,
            sizeBytes: null,
            cursor: [validity, String(lastUid)].join(REF_SEPARATOR),
            cursorOnly: true,
          });
        }
        return items.sort(
          (a, b) => Number(a.cursor?.split('|')[1]) - Number(b.cursor?.split('|')[1])
        );
      });
    },

    async fetchImportable(ref: string): Promise<ConnectorImportedBlob> {
      const [validity, uid, part] = ref.split(REF_SEPARATOR);
      if (!validity || !uid || !part) throw new Error('IMAP_REF_INVALID');
      const settings = settingsOrThrow(credentials);
      return withImapMailbox(settings, async (client) => {
        if (uidValidityOf(client) !== validity) throw new Error('IMAP_UIDVALIDITY_CHANGED');
        const { meta, content } = await client.download(uid, part, {
          uid: true,
          maxBytes: MAX_ATTACHMENT_BYTES,
        });
        const chunks: Buffer[] = [];
        for await (const chunk of content) {
          if (Buffer.isBuffer(chunk)) chunks.push(chunk);
          else if (chunk instanceof Uint8Array) chunks.push(Buffer.from(chunk));
        }
        const buffer = Buffer.concat(chunks);
        return {
          ref,
          filename: meta.filename?.trim() ? meta.filename.trim() : `${uid}-${part}.bin`,
          mimeType: meta.contentType ? meta.contentType : 'application/octet-stream',
          buffer,
        };
      });
    },
  };
  return { source };
}

/** Logs in and opens the folder; returns the number of messages in it. */
export async function probeImapMailbox(credentials: ConnectorConfigurationInput): Promise<number> {
  const settings = settingsOrThrow(credentials);
  return withImapMailbox(settings, (client) => {
    const mailbox = client.mailbox;
    return Promise.resolve(mailbox && typeof mailbox === 'object' ? mailbox.exists : 0);
  });
}
