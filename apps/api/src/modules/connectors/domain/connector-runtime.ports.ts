// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  ConnectorExportInput,
  ConnectorExportResult,
  ConnectorImportableItem,
  ConnectorImportedBlob,
} from './connector-runtime.types.js';

export interface ConnectorSourcePort {
  /**
   * `since` limits a mailbox to mail received from that instant on; `after` is the opaque cursor of the
   * last item a previous run finished (items come oldest first, so the newest `cursor` is the next one).
   */
  listImportables(options: {
    limit: number;
    since?: Date;
    after?: string;
  }): Promise<ConnectorImportableItem[]>;
  fetchImportable(ref: string): Promise<ConnectorImportedBlob>;
}

export interface ConnectorSinkPort {
  exportDocument(input: ConnectorExportInput): Promise<ConnectorExportResult>;
}

export interface ConnectorRuntimePorts {
  source?: ConnectorSourcePort;
  sink?: ConnectorSinkPort;
}
