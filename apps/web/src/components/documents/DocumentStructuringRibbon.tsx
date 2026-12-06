// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentDto, ExtractedField, FieldSuggestionRow } from '@docuvate/contracts';
import { ArrowRight, CheckCheck, Table2, Tag, Undo2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { summarizeDocumentOpenWork } from '../../lib/documentOpenWork';
import { documentStageState } from '../../lib/documentPipeline';
import {
  safeConfirmKeys,
  type SuggestionRejectRef,
  workbenchRows,
} from '../../lib/reviewWorkbench';
import { ribbonActionClass } from '../../lib/ribbonAction';
import { documentAspectHref } from '../../lib/documentDetailUrl';
import { routes } from '../../lib/routes';
import { type StructuringAspect, structuringAspects } from '../../lib/structuringAspects';
import { AppRibbon, RibbonGroup } from '../layout/AppRibbon';
import { StagePill } from '../pipeline';
import { useToastNotify } from '../save';
import { Button } from '../ui/Button';
import { DocumentHomeStrip } from './DocumentHomeStrip';

function reviewDocumentHref(documentId: string): string {
  return documentAspectHref(documentId, 'fields', { review: true });
}

interface DocumentStructuringRibbonProps {
  doc: DocumentDto;
  fields: readonly ExtractedField[];
  suggestions: readonly FieldSuggestionRow[];
  rejects: readonly SuggestionRejectRef[];
  reviewable: boolean;
  saving: boolean;
  nextDocumentId: string | null;
  activeAspect: StructuringAspect | null;
  onOpenAspect: (aspect: StructuringAspect) => void;
  onConfirmMany: (keys: string[]) => void;
  /** Show structuring tabs (layout workspace and/or reviewable). */
  showAspects: boolean;
  /** Opens the labels gallery (not a Struktur primary). */
  onOpenLabels?: () => void;
  labelsOpen?: boolean;
  /**
   * Word-style object focus: Home tabs stay; a contextual “Tabellen-Tools” tab
   * appears while a table is selected. Leaving Home does not deselect the table.
   */
  objectFocus?: 'table' | null;
}

/**
 * Permanent Home strip + optional Word-like contextual table tab.
 * Table tools themselves live in the context band under that tab.
 */
export function DocumentStructuringRibbon({
  doc,
  fields,
  suggestions,
  rejects,
  reviewable,
  saving,
  nextDocumentId,
  activeAspect,
  onOpenAspect,
  onConfirmMany,
  showAspects,
  onOpenLabels,
  labelsOpen = false,
  objectFocus = null,
}: DocumentStructuringRibbonProps) {
  const tableSelected = objectFocus === 'table';
  const tableToolsTabActive = tableSelected && activeAspect === 'table';
  const { t } = useTranslation();
  const { undoLatest, canUndo } = useToastNotify();
  const title = doc.title.trim() || doc.filename;
  const aspects = useMemo(
    () => structuringAspects(doc, { fields, suggestions, rejects }),
    [doc, fields, suggestions, rejects]
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod || event.key.toLowerCase() !== 'z' || event.shiftKey) return;
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable) return;
      }
      if (!canUndo) return;
      event.preventDefault();
      undoLatest();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
    };
  }, [canUndo, undoLatest]);
  const rows = useMemo(
    () => workbenchRows(fields, suggestions, rejects),
    [fields, suggestions, rejects]
  );
  const openWork = useMemo(
    () => summarizeDocumentOpenWork(doc, fields, suggestions, rejects),
    [doc, fields, suggestions, rejects]
  );
  const safeKeys = safeConfirmKeys(rows);

  if (!showAspects && !reviewable) {
    return null;
  }

  return (
    <AppRibbon>
      {showAspects ? (
        <RibbonGroup label={t('ribbon.structure')} kind="navigate" order={1} showCaption={false}>
          <DocumentHomeStrip
            statuses={aspects}
            active={activeAspect}
            /** Table has its own contextual tab — do not light “Seite” for it. */
            mapTableToLayout={!tableSelected}
            onOpen={(aspect) => {
              onOpenAspect(aspect);
              if (aspect !== 'fields') return;
              window.requestAnimationFrame(() => {
                document
                  .querySelector('.review-workbench')
                  ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
              });
            }}
          />
          {onOpenLabels ? (
            <Button
              type="button"
              size="sm"
              variant={labelsOpen ? 'secondary' : 'ghost'}
              className={`document-ribbon-labels-cta ${ribbonActionClass(
                labelsOpen ? 'secondary' : 'tertiary'
              )}`}
              aria-pressed={labelsOpen}
              data-testid="structuring-labels-cta"
              onClick={onOpenLabels}
            >
              <Tag size={16} strokeWidth={2} aria-hidden />
              {t('documents.tabLabels')}
              {openWork.openLabels > 0 ? (
                <span className="document-ribbon-tab-badge document-ribbon-tab-badge--open">
                  {openWork.openLabels}
                </span>
              ) : null}
            </Button>
          ) : null}
        </RibbonGroup>
      ) : null}

      {tableSelected ? (
        <RibbonGroup
          label={t('ribbon.tableTools')}
          kind="act"
          order={2}
          showCaption={false}
        >
          <div
            className="ribbon-contextual-tabs"
            data-testid="table-contextual-tabs"
            data-active={tableToolsTabActive ? '1' : '0'}
          >
            <span className="ribbon-contextual-tabs-banner" aria-hidden>
              {t('documents.layoutTableToolsBanner')}
            </span>
            <Button
              type="button"
              role="tab"
              size="sm"
              variant={tableToolsTabActive ? 'secondary' : 'ghost'}
              className={`ribbon-contextual-tab ${ribbonActionClass(
                tableToolsTabActive ? 'secondary' : 'tertiary'
              )}`}
              aria-selected={tableToolsTabActive}
              data-testid="structuring-primary-table"
              onClick={() => {
                onOpenAspect('table');
              }}
            >
              <Table2 size={16} strokeWidth={2} aria-hidden />
              <span>{t('documents.layoutTableFocusLabel')}</span>
            </Button>
          </div>
        </RibbonGroup>
      ) : null}

      <RibbonGroup label={t('ribbon.edit')} kind="act" order={3} showCaption={false}>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className={ribbonActionClass('tertiary')}
          disabled={!canUndo}
          data-testid="structuring-home-undo"
          title={t('common.undo')}
          aria-keyshortcuts="Meta+Z Control+Z"
          onClick={() => {
            undoLatest();
          }}
        >
          <Undo2 size={16} strokeWidth={2} aria-hidden />
          {t('common.undo')}
        </Button>
      </RibbonGroup>

      {reviewable && !tableToolsTabActive ? (
        <RibbonGroup label={t('ribbon.review')} kind="act" order={4}>
          <div className="review-workbench-actions">
            <Button
              type="button"
              size="sm"
              variant={safeKeys.length > 0 ? 'primary' : 'secondary'}
              className={`ribbon-action ribbon-action--${safeKeys.length > 0 ? 'primary' : 'secondary'}`}
              disabled={saving || safeKeys.length === 0}
              onClick={() => {
                onConfirmMany(safeKeys);
              }}
            >
              <CheckCheck size={16} strokeWidth={2} aria-hidden />
              {t('pipeline.workbench.acceptSafe', { count: safeKeys.length })}
            </Button>
            {nextDocumentId ? (
              <Link
                to={reviewDocumentHref(nextDocumentId)}
                className={ribbonActionClass(openWork.isDone ? 'primary' : 'secondary', {
                  className: 'review-workbench-next',
                })}
                aria-keyshortcuts="N"
              >
                {t('pipeline.workbench.next')}
                <ArrowRight size={16} strokeWidth={2} aria-hidden />
              </Link>
            ) : (
              <Link to={routes.reviewQueue} className={ribbonActionClass('tertiary')}>
                {t('pipeline.viewer.review.queueAction')}
              </Link>
            )}
          </div>
        </RibbonGroup>
      ) : null}

      <RibbonGroup
        label={t('ribbon.identity')}
        kind="view"
        align="end"
        order={9}
        showCaption={false}
      >
        <div className="structuring-ribbon-meta" data-testid="structuring-ribbon-meta">
          <StagePill state={documentStageState(doc)} status={doc.status} />
          <p
            className="structuring-ribbon-meta-title"
            title={`${title}${doc.filename !== title ? ` · ${doc.filename}` : ''}`}
          >
            {title}
          </p>
        </div>
      </RibbonGroup>
    </AppRibbon>
  );
}
