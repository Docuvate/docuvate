// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentDto } from '@docuvate/contracts';

import { documentStageState } from '../../lib/documentPipeline';
import { StagePill } from '../pipeline';
import { DocumentDetailOverflowMenu } from './DocumentDetailOverflowMenu';

/** Panel kinds still used by pipeline header / openPanel routing (details inline; Felder/Labels gallery). */
export type InspectorPanel = 'fields' | 'details' | 'labels';

interface DocumentDetailMetaBarProps {
  doc: DocumentDto;
  onDelete: () => void;
  onOpenLabels?: () => void;
  onRequeueExtraction?: () => void;
  requeueBusy?: boolean;
  showTechnicalDetails?: boolean;
  onShowTechnicalDetailsChange?: (open: boolean) => void;
  /**
   * When true, StagePill + title live in the primary ribbon (read-only end).
   * Meta bar keeps only document overflow actions beside the back link.
   */
  identityInRibbon?: boolean;
}

export function DocumentDetailMetaBar({
  doc,
  onDelete,
  onOpenLabels,
  onRequeueExtraction,
  requeueBusy = false,
  showTechnicalDetails = false,
  onShowTechnicalDetailsChange,
  identityInRibbon = false,
}: DocumentDetailMetaBarProps) {
  const title = doc.title.trim() || doc.filename;

  return (
    <header
      className={
        identityInRibbon
          ? 'document-detail-meta document-detail-meta--actions-only'
          : 'document-detail-meta'
      }
    >
      {identityInRibbon ? (
        <h1 className="visually-hidden" data-ux="page-title">
          {title}
        </h1>
      ) : null}
      <div className="document-detail-meta-top">
        {identityInRibbon ? null : (
          <div className="document-detail-meta-primary">
            <StagePill state={documentStageState(doc)} status={doc.status} />
            <h1
              className="document-detail-title"
              data-ux="page-title"
              title={`${title}${doc.filename !== title ? ` · ${doc.filename}` : ''}`}
            >
              {title}
            </h1>
          </div>
        )}
        <div className="document-detail-meta-actions">
          <DocumentDetailOverflowMenu
            doc={doc}
            onDelete={onDelete}
            onOpenLabels={onOpenLabels}
            onRequeueExtraction={onRequeueExtraction}
            requeueBusy={requeueBusy}
            showTechnicalDetails={showTechnicalDetails}
            onShowTechnicalDetailsChange={onShowTechnicalDetailsChange}
          />
        </div>
      </div>
    </header>
  );
}
