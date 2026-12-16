// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
export interface ConnectorImportableItem {
  ref: string;
  title: string;
  mimeType: string | null;
  sizeBytes: number | null;
  /** Position of the message in its mailbox; mail sources only. */
  cursor?: string;
  /** Marks a message without usable attachments: it only moves the cursor on and is never fetched. */
  cursorOnly?: boolean;
}

export interface ConnectorImportedBlob {
  ref: string;
  filename: string;
  mimeType: string;
  buffer: Buffer;
}

export interface ConnectorExportInput {
  documentId: string;
  filename: string;
  mimeType: string;
  buffer: Buffer;
  /** Optional destination hint (S3 key, Paperless title prefix, …). */
  destinationRef?: string;
}

export interface ConnectorExportResult {
  ref: string;
}
