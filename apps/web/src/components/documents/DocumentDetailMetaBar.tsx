// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentDto } from '@docuvate/contracts';
import { ArrowLeft, MoreHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { type ExtensionPanelTab, isExtensionPanelTab } from '../../extensions';
import { documentContentUrl } from '../../lib/api';
import { documentStageState } from '../../lib/documentPipeline';
import { routes } from '../../lib/routes';
import { AppRibbon } from '../layout/AppRibbon';
import { StagePill, useDocumentFieldExport } from '../pipeline';
import { Menu, MenuContent, MenuTrigger } from '../ui/overlay/Menu';

/** Core inspector panels: the field review (when there is something to review), details and labels. */
type CoreInspectorPanel = 'fields' | 'details' | 'labels';

/** Core panels plus the document panels of a web extension (`ext:<id>`). */
export type InspectorPanel = CoreInspectorPanel | ExtensionPanelTab;

interface DocumentDetailMetaBarProps {
  doc: DocumentDto;
  onDelete: () => void;
  onRequeueExtraction?: () => void;
  requeueBusy?: boolean;
  showTechnicalDetails?: boolean;
  onShowTechnicalDetailsChange?: (open: boolean) => void;
  /** The document's ribbon tabs, between the title and the document menu. */
  children?: ReactNode;
}

export const DOCUMENT_DETAIL_TAB_PANEL_IDS: Record<CoreInspectorPanel, string> = {
  fields: 'document-detail-panel-fields',
  details: 'document-detail-panel-details',
  labels: 'document-detail-panel-labels',
};

function isCoreInspectorPanel(panel: InspectorPanel): panel is CoreInspectorPanel {
  return panel === 'fields' || panel === 'details' || panel === 'labels';
}

/** DOM id of the tab's panel (for aria-controls and scrolling). */
export function inspectorPanelDomId(panel: InspectorPanel): string {
  return isCoreInspectorPanel(panel)
    ? DOCUMENT_DETAIL_TAB_PANEL_IDS[panel]
    : `document-detail-panel-${panel.replace(':', '-')}`;
}

/** DOM id of the tab button. */
export function inspectorTabDomId(panel: InspectorPanel): string {
  return `document-detail-tab-${panel.replace(':', '-')}`;
}

/** `?tab=` value of a deep link, if it names an available panel. */
export function parseInspectorTabParam(value: string | null): InspectorPanel | undefined {
  if (value === 'details' || value === 'labels' || value === 'fields') return value;
  if (value && isExtensionPanelTab(value)) return value;
  return undefined;
}

export function DocumentDetailMetaBar({
  doc,
  onDelete,
  onRequeueExtraction,
  requeueBusy = false,
  showTechnicalDetails = false,
  onShowTechnicalDetailsChange,
  children,
}: DocumentDetailMetaBarProps) {
  const { t } = useTranslation();
  const fieldExport = useDocumentFieldExport(doc.id);
  const title = doc.title.trim() || doc.filename;

  return (
    <AppRibbon placement="tabs">
      <div className="ribbon-doc-title" data-testid="ribbon-doc-title">
        <Link
          to={routes.documents}
          className="ribbon-doc-back"
          aria-label={t('documents.breadcrumbDocuments')}
          title={t('documents.breadcrumbDocuments')}
        >
          <ArrowLeft size={16} strokeWidth={2} aria-hidden />
        </Link>
        <StagePill state={documentStageState(doc)} status={doc.status} />
        <h1
          className="document-detail-title"
          data-ux="page-title"
          title={`${title}${doc.filename !== title ? ` · ${doc.filename}` : ''}`}
        >
          {title}
        </h1>
      </div>
      {children}
      <div className="ribbon-doc-end">
          <Menu>
            <MenuTrigger
              className="document-detail-overflow-trigger btn btn-ghost"
              aria-label={t('documents.moreActionsAria')}
            >
              <MoreHorizontal size={18} strokeWidth={2} aria-hidden />
            </MenuTrigger>
            <MenuContent
              className="document-detail-overflow-panel popover-surface"
              align="end"
            >
              <a
                className="document-detail-overflow-item"
                role="menuitem"
                href={documentContentUrl(doc.id, true)}
                download={doc.filename}
              >
                {t('documents.downloadOriginal')}
              </a>
              {doc.status === 'ready' ? (
                <>
                  <button
                    type="button"
                    className="document-detail-overflow-item"
                    role="menuitem"
                    disabled={fieldExport.busy}
                    onClick={() => void fieldExport.exportAs('csv')}
                  >
                    {t('pipeline.viewer.export.csv')}
                  </button>
                  <button
                    type="button"
                    className="document-detail-overflow-item"
                    role="menuitem"
                    disabled={fieldExport.busy}
                    onClick={() => void fieldExport.exportAs('json')}
                  >
                    {t('pipeline.viewer.export.json')}
                  </button>
                  <hr className="document-detail-overflow-divider" />
                </>
              ) : null}
              {onRequeueExtraction ? (
                <button
                  type="button"
                  className="document-detail-overflow-item"
                  role="menuitem"
                  disabled={requeueBusy}
                  onClick={onRequeueExtraction}
                >
                  {t('documents.reprocess')}
                </button>
              ) : null}
              {onShowTechnicalDetailsChange ? (
                <button
                  type="button"
                  className="document-detail-overflow-item"
                  role="menuitemcheckbox"
                  aria-checked={showTechnicalDetails}
                  onClick={() => { onShowTechnicalDetailsChange(!showTechnicalDetails); }}
                >
                  {showTechnicalDetails
                    ? t('documents.technicalDetailsHide')
                    : t('documents.technicalDetailsShow')}
                </button>
              ) : null}
              <button
                type="button"
                className="document-detail-overflow-item document-detail-overflow-item-danger"
                role="menuitem"
                onClick={onDelete}
              >
                {t('common.delete')}
              </button>
            </MenuContent>
          </Menu>
      </div>
    </AppRibbon>
  );
}
