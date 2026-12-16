// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { MessageStructureObject } from 'imapflow';
import { describe, expect, it } from 'vitest';

import { ConnectorTargetBlockedError } from '../shared/connector-network-guard.js';
import { parseImapSettings } from './imap-mail.config.js';
import { imapFailureKey } from './imap-mail.connector.js';
import { collectAttachmentParts } from './imap-mail.runtime.js';

describe('parseImapSettings', () => {
  it('cleans the input and fills defaults; the password stays as typed', () => {
    const r = parseImapSettings({
      host: ' imaps://mail.example.com/ ',
      username: ' me@example.com ',
      password: 'p@ss:w/rd#1?x%\n',
    });
    expect(r).toEqual({
      ok: true,
      settings: {
        host: 'mail.example.com',
        port: 993,
        security: 'tls',
        username: 'me@example.com',
        password: 'p@ss:w/rd#1?x%',
        folder: 'INBOX',
        importSince: null,
      },
    });
  });

  it('uses STARTTLS for port 143 and reads the start date', () => {
    const r = parseImapSettings({
      host: 'h',
      port: '143',
      username: 'u',
      password: 'p',
      import_since: '2026-01-31',
    });
    expect(r).toMatchObject({
      ok: true,
      settings: { port: 143, security: 'starttls', importSince: new Date('2026-01-31T00:00:00Z') },
    });
  });

  it('names the first bad field without echoing values', () => {
    expect(parseImapSettings({ host: 'a b', username: 'u', password: 'p' })).toEqual({
      ok: false,
      field: 'host',
    });
    expect(parseImapSettings({ host: 'h', port: '99999', username: 'u', password: 'p' })).toEqual({
      ok: false,
      field: 'port',
    });
    expect(parseImapSettings({ host: 'h', security: 'ssl', username: 'u', password: 'p' })).toEqual(
      { ok: false, field: 'security' }
    );
    expect(parseImapSettings({ host: 'h', username: 'u', password: '' })).toEqual({
      ok: false,
      field: 'password',
    });
    expect(
      parseImapSettings({ host: 'h', username: 'u', password: 'p', import_since: 'gestern' })
    ).toEqual({ ok: false, field: 'import_since' });
  });
});

describe('collectAttachmentParts', () => {
  const text: MessageStructureObject = { part: '1', type: 'text/plain' };
  const pdf: MessageStructureObject = {
    part: '2',
    type: 'application/pdf',
    disposition: 'attachment',
    dispositionParameters: { filename: 'Rechnung.pdf' },
    size: 1200,
  };
  const inline: MessageStructureObject = {
    part: '3',
    type: 'image/png',
    id: '<logo@x>',
    disposition: 'inline',
    parameters: { name: 'logo.png' },
  };
  const named: MessageStructureObject = {
    part: '4.1',
    type: 'image/jpeg',
    parameters: { name: 'scan.jpg' },
  };

  it('returns named attachments and skips text and inline pictures with a content id', () => {
    const root: MessageStructureObject = {
      type: 'multipart/mixed',
      childNodes: [
        text,
        pdf,
        inline,
        { type: 'multipart/related', part: '4', childNodes: [named] },
      ],
    };
    expect(collectAttachmentParts(root)).toEqual([
      { part: '2', filename: 'Rechnung.pdf', mimeType: 'application/pdf', size: 1200 },
      { part: '4.1', filename: 'scan.jpg', mimeType: 'image/jpeg', size: null },
    ]);
  });

  it('handles a single-part message that is itself the attachment', () => {
    expect(
      collectAttachmentParts({
        type: 'application/pdf',
        disposition: 'attachment',
        parameters: { name: 'a.pdf' },
      })
    ).toEqual([{ part: '1', filename: 'a.pdf', mimeType: 'application/pdf', size: null }]);
    expect(collectAttachmentParts(undefined)).toEqual([]);
  });
});

describe('imapFailureKey', () => {
  it('maps failures to translation keys without server text', () => {
    expect(imapFailureKey(new ConnectorTargetBlockedError('private', 'nas.local'))).toBe(
      'connectors.errors.targetNotAllowed'
    );
    expect(imapFailureKey(Object.assign(new Error('x'), { authenticationFailed: true }))).toBe(
      'connectors.errors.imapAuthFailed'
    );
    expect(imapFailureKey(Object.assign(new Error('x'), { code: 'NONEXISTENT' }))).toBe(
      'connectors.errors.imapFolderMissing'
    );
    expect(imapFailureKey(new Error('ECONNREFUSED'))).toBe('connectors.errors.imapUnreachable');
  });
});
