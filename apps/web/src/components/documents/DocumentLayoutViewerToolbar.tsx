// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ChevronDown, Eye, FileText, RotateCw, ScanText } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { reconstructionQualityTone } from '../../lib/layoutReconstructionQuality';
import { ribbonActionClass } from '../../lib/ribbonAction';
import { segmentedToolbarClass } from '../../lib/segmentedControlClasses';
import { IconButton } from '../ui/IconButton';
import { MenuItem } from '../ui/MenuItem';
import { Menu, MenuContent, MenuTrigger } from '../ui/overlay/Menu';
import { SegmentedControl } from '../ui/SegmentedControl';
import { LAYOUT_IR_ZOOM_STEPS, type LayoutIrZoomStep } from './ExtractedLayoutHtmlFrame';

export type LeftDocumentMode = 'original' | 'text';

interface DocumentLayoutViewerToolbarProps {
  showTechnicalDetails: boolean;
  qualityTone: ReturnType<typeof reconstructionQualityTone>;
  qualityPage: number;
  pageLabel?: string;
  leftMode: LeftDocumentMode;
  onLeftModeChange: (mode: LeftDocumentMode) => void;
  zoom: LayoutIrZoomStep;
  onZoomChange: (zoom: LayoutIrZoomStep) => void;
  onRotate?: () => void;
}

/**
 * Compact in-viewer chrome: zoom / rotate / Original↔OCR + page label.
 * Keeps Ansicht out of the app ribbon so the PDF gets vertical space.
 */
export function DocumentLayoutViewerToolbar({
  showTechnicalDetails,
  qualityTone,
  qualityPage,
  pageLabel,
  leftMode,
  onLeftModeChange,
  zoom,
  onZoomChange,
  onRotate,
}: DocumentLayoutViewerToolbarProps) {
  const { t } = useTranslation();
  const showQuality = showTechnicalDetails && qualityTone !== 'unknown';
  const zoomOptions = useMemo(
    () => LAYOUT_IR_ZOOM_STEPS.map((step) => ({ value: String(step), label: `${String(step)}%` })),
    []
  );
  const viewLabel =
    leftMode === 'text' ? t('documents.layoutViewText') : t('documents.layoutViewOriginal');

  return (
    <div
      className="layout-viewer-toolbar layout-viewer-toolbar--compact"
      data-testid="layout-viewer-toolbar"
    >
      <div className="layout-ansicht-ribbon" data-testid="layout-ansicht-ribbon">
        <SegmentedControl
          ariaLabel={t('documents.layoutZoomAria')}
          className={segmentedToolbarClass('layout-zoom-switch', 'segmented-control--zoom')}
          value={String(zoom)}
          options={zoomOptions}
          onChange={(value) => {
            const next = LAYOUT_IR_ZOOM_STEPS.find((step) => String(step) === value);
            if (next !== undefined) {
              onZoomChange(next);
            }
          }}
        />
        {onRotate ? (
          <IconButton
            icon={RotateCw}
            size="sm"
            data-testid="pdf-viewer-rotate-clockwise"
            label={t('documents.pdfRotateClockwise')}
            onClick={onRotate}
          />
        ) : null}
        <Menu>
          <MenuTrigger
            className={ribbonActionClass('tertiary', {
              menu: true,
              className: 'layout-view-menu-trigger',
            })}
            aria-label={t('documents.layoutViewMenuAria', { view: viewLabel })}
            title={t('documents.layoutViewMenuAria', { view: viewLabel })}
          >
            <Eye size={16} strokeWidth={1.75} aria-hidden />
            <span>{viewLabel}</span>
            <ChevronDown size={14} strokeWidth={2} aria-hidden />
          </MenuTrigger>
          <MenuContent className="popover-surface layout-view-menu" align="end">
            <MenuItem
              role="menuitemradio"
              aria-checked={leftMode === 'original'}
              icon={FileText}
              label={t('documents.layoutViewOriginal')}
              variant={leftMode === 'original' ? 'active' : 'default'}
              onClick={() => {
                onLeftModeChange('original');
              }}
            />
            <MenuItem
              role="menuitemradio"
              aria-checked={leftMode === 'text'}
              icon={ScanText}
              label={t('documents.layoutViewText')}
              variant={leftMode === 'text' ? 'active' : 'default'}
              onClick={() => {
                onLeftModeChange('text');
              }}
            />
          </MenuContent>
        </Menu>
      </div>
      {pageLabel ? <span className="layout-viewer-page-label muted">{pageLabel}</span> : null}
      {showQuality ? (
        <span
          className={`layout-quality-badge layout-quality-badge-technical layout-quality-badge-${qualityTone}`}
          title={t('documents.layoutQualityTooltip')}
        >
          {qualityTone === 'good'
            ? t('documents.layoutQualityGood')
            : t('documents.layoutQualityReviewPlain', { page: qualityPage })}
        </span>
      ) : null}
    </div>
  );
}
