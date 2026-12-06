// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentRegionDto } from '@docuvate/contracts';
import { PencilRuler, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import { cellLooksLikeCidGarbage } from '../../lib/cidGarbageText';
import { ribbonActionClass } from '../../lib/ribbonAction';
import type { TableStructureChoice } from '../../lib/tableLayouts';
import { RibbonGroup } from '../layout/AppRibbon';
import { useAppRibbonContextSlot } from '../layout/appRibbonContext';
import { Button } from '../ui/Button';
import type { TableGalleryPick } from './DocumentTableGallery';
import { useTableStructureEditorContext } from './table/TableStructureEditorContext';
import { TableStructureTools } from './table/TableStructureTools';

interface TableContextRibbonProps {
  region: DocumentRegionDto;
  index: number;
  picks: readonly TableGalleryPick[];
  onSelectPick: (pick: TableGalleryPick) => void;
  selectedCell: { row: number; col: number } | null;
  onSaveCell: (row: number, col: number, text: string) => void;
  onLayoutApply?: (choice: TableStructureChoice) => void;
  onRedetect?: () => void;
  redetectBusy?: boolean;
  onDelete?: () => void;
  onClose?: () => void;
  onRequeueExtraction?: () => void;
  requeueBusy?: boolean;
  /** Draw/split internal grid lines (off by default — frame + redetect first). */
  guidesInteractive: boolean;
  onGuidesInteractiveChange: (next: boolean) => void;
}

/**
 * Object ribbon for one table: frame → redetect as the dumb path; line drawing opt-in.
 */
export function TableContextRibbon({
  region,
  index,
  picks,
  onSelectPick,
  selectedCell,
  onSaveCell,
  onLayoutApply,
  onRedetect,
  redetectBusy = false,
  onDelete,
  onClose,
  onRequeueExtraction,
  requeueBusy = false,
  guidesInteractive,
  onGuidesInteractiveChange,
}: TableContextRibbonProps) {
  const slot = useAppRibbonContextSlot();
  const { t } = useTranslation();
  const editor = useTableStructureEditorContext();
  const inputId = useId();
  const cellText =
    selectedCell && region.table
      ? (region.table.cells.find(
          (cell) => cell.row === selectedCell.row && cell.col === selectedCell.col
        )?.text ?? '')
      : '';
  const [draft, setDraft] = useState(cellText);
  const cid = cellLooksLikeCidGarbage(cellText);
  const hasCidCells =
    cid || (region.table?.cells.some((cell) => cellLooksLikeCidGarbage(cell.text)) ?? false);

  useEffect(() => {
    setDraft(cellText);
  }, [cellText, selectedCell?.row, selectedCell?.col, region.id]);

  if (!slot || !editor || !region.table || onLayoutApply === undefined) {
    return null;
  }

  const commitCell = () => {
    if (!selectedCell) return;
    const next = draft.trim() === cellText.trim() ? draft : draft;
    if (next === cellText) return;
    onSaveCell(selectedCell.row, selectedCell.col, next);
  };

  return createPortal(
    <RibbonGroup label={t('ribbon.tableTools')} kind="act" showCaption={false}>
      <div className="table-context-ribbon" data-testid="table-context-ribbon">
        {picks.length > 1 ? (
          <div
            className="table-context-picks"
            role="tablist"
            aria-label={t('documents.layoutTabTables')}
            data-testid="table-gallery-picks"
          >
            {picks.map((pick) => {
              const selected = pick.kind === 'region' && pick.id === region.id;
              return (
                <button
                  key={`${pick.kind}:${pick.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={
                    selected
                      ? 'table-context-pick table-context-pick--active'
                      : 'table-context-pick'
                  }
                  data-testid={`table-gallery-pick-${pick.kind}-${pick.id}`}
                  onClick={() => {
                    onSelectPick(pick);
                  }}
                >
                  {pick.label}
                </button>
              );
            })}
          </div>
        ) : null}

        <p className="table-context-ribbon-guide" data-testid="table-edit-guide">
          {guidesInteractive
            ? t('documents.layoutTableDrawGuidesGuide')
            : selectedCell
              ? null
              : t('documents.layoutTableFrameGuide')}
        </p>

        {selectedCell ? (
          <div className="table-context-cell-edit" data-testid="table-cell-ribbon-editor">
            <label className="table-context-cell-label" htmlFor={inputId}>
              {t('documents.tableCellAria', {
                row: selectedCell.row + 1,
                col: selectedCell.col + 1,
              })}
            </label>
            <input
              id={inputId}
              className={`table-context-cell-input${cid ? ' table-context-cell-input--cid' : ''}`}
              value={draft}
              autoFocus
              placeholder={
                cid ? t('documents.layoutTableCidPlaceholder') : t('documents.selectionEmptyValue')
              }
              onChange={(event) => {
                setDraft(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  commitCell();
                }
                if (event.key === 'Escape') {
                  setDraft(cellText);
                }
              }}
              onBlur={() => {
                commitCell();
              }}
            />
            {cid ? (
              <span className="table-context-cell-cid">
                {t('documents.layoutTableCidCellHint')}
              </span>
            ) : null}
          </div>
        ) : null}

        {onRedetect ? (
          <Button
            type="button"
            size="sm"
            variant="primary"
            className={ribbonActionClass('primary')}
            data-testid="table-redetect-grid"
            title={t('documents.layoutTableRedetectHint')}
            disabled={redetectBusy}
            aria-busy={redetectBusy}
            onClick={onRedetect}
          >
            <RefreshCw size={14} aria-hidden />
            {redetectBusy ? t('tableLayouts.redetectBusy') : t('tableLayouts.redetectGrid')}
          </Button>
        ) : null}

        <Button
          type="button"
          size="sm"
          variant={guidesInteractive ? 'secondary' : 'ghost'}
          className={ribbonActionClass(guidesInteractive ? 'secondary' : 'tertiary')}
          data-testid="table-guides-mode"
          aria-pressed={guidesInteractive}
          onClick={() => {
            onGuidesInteractiveChange(!guidesInteractive);
          }}
        >
          <PencilRuler size={14} aria-hidden />
          {guidesInteractive
            ? t('documents.layoutTableGuidesDone')
            : t('documents.layoutTableGuidesDraw')}
        </Button>

        {hasCidCells && onRequeueExtraction ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            data-testid="table-gallery-cid-requeue"
            disabled={requeueBusy}
            onClick={onRequeueExtraction}
          >
            {requeueBusy ? t('documents.cidGarbageRequeueBusy') : t('documents.cidGarbageRequeue')}
          </Button>
        ) : null}

        <TableStructureTools
          editor={editor}
          index={index}
          placement="ribbon"
          onLayoutApply={onLayoutApply}
        />

        {onDelete ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className={ribbonActionClass('tertiary')}
            data-testid="table-context-delete"
            title={t('documents.layoutTableDelete')}
            onClick={onDelete}
          >
            <Trash2 size={14} aria-hidden />
            {t('documents.layoutTableDelete')}
          </Button>
        ) : null}

        {onClose ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className={ribbonActionClass('secondary')}
            data-testid="table-context-close"
            onClick={onClose}
          >
            {t('documents.layoutTableDone')}
          </Button>
        ) : null}
      </div>
    </RibbonGroup>,
    slot
  );
}
