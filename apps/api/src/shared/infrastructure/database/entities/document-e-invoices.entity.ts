// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';

import { DocumentsEntity } from './documents.entity.js';

@Entity('document_e_invoices', { schema: 'public' })
export class DocumentEInvoicesEntity {
  @PrimaryColumn('uuid', { name: 'document_id' })
  documentId: string;

  @Column('jsonb', { name: 'invoice' })
  invoice: Record<string, unknown>;

  @Column('timestamp with time zone', {
    name: 'created_at',
    default: () => 'now()',
  })
  createdAt: Date;

  @OneToOne(() => DocumentsEntity, { onDelete: 'CASCADE' })
  @JoinColumn([{ name: 'document_id', referencedColumnName: 'id' }])
  document: DocumentsEntity;
}
