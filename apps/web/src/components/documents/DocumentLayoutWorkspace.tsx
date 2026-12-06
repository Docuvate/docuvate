// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  ApplyFieldCorrectionRequest,
  ApplyTableCorrectionRequest,
  DocumentDto,
  ExtractedField,
  ExtractionBlock,
  RecognizedFieldDefinitionDto,
} from '@docuvate/contracts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  applyDocumentFieldCorrection,
  applyDocumentTableCorrection,
  confirmDocumentField,
  withdrawDocumentFieldCorrection,
  withdrawDocumentTableCorrection,
} from '../../lib/api';
import { formatUserFacingError } from '../../lib/apiErrors';
import { isExtractionPending } from '../../lib/documentExtractionState';
import { withSavedFieldValue } from '../../lib/documentFieldValueRowState';
import { textHasCidGarbage } from '../../lib/cidGarbageText';
import { findBlockIndexAtPoint } from '../../lib/extractionLayout';
import { findFieldRegion } from '../../lib/findFieldRegion';
import { layoutIrDocumentFromPageSummaries } from '../../lib/layoutIrPages';
import { hitTestLayoutOverlay, overlayForExtractionBlock } from '../../lib/layoutOverlayModel';
import {
  firstPageBelowSsimFloor,
  reconstructionQualityTone,
} from '../../lib/layoutReconstructionQuality';
import { useFeatureFlags } from '../../lib/remoteConfig';
import { sourceChipPageLabel } from '../../lib/sourceChipLabel';
import type { StructuringPrimary } from '../../lib/structuringRibbon';
import { summarizeLayoutDetections } from '../../lib/summarizeLayoutDetections';
import type { TableStructureChoice } from '../../lib/tableLayouts';
import { thinOcrPages } from '../../lib/thinOcrPages';
import { useDocumentLayoutIr } from '../../lib/useDocumentLayoutIr';
import { useDocumentPageTransforms } from '../../lib/useDocumentPageTransforms';
import { useDocumentRegionLayers } from '../../lib/useDocumentRegionLayers';
import { useLayoutCompare } from '../../lib/useLayoutCompare';
import { useViewportMaxWidth } from '../../lib/useViewportMaxWidth';
import {
  buildWorkspaceLayoutOverlays,
  buildWorkspacePdfOverlays,
  regionFieldOverlayId,
  regionIdFromFieldOverlay,
  regionIdFromTableOverlay,
  regionTableOverlayId,
} from '../../lib/workspacePdfOverlays';
import { useToast } from '../save';
import { Card } from '../ui/Card';
import { DocumentExtractionRecovery } from './DocumentExtractionRecovery';
import { DocumentFieldMarkHint, useDocumentFieldMarking } from './DocumentFieldMarkHint';
import {
  type AdvancedViewerMode,
  DocumentLayoutAdvancedPanel,
} from './DocumentLayoutAdvancedPanel';
import { DocumentLayoutCompareView } from './DocumentLayoutCompareView';
import { DocumentLayoutCorrectionSheets } from './DocumentLayoutCorrectionSheets';
import { DocumentLayoutOriginalStage } from './DocumentLayoutOriginalStage';
import { DocumentLayoutPaneTabs, useLayoutMobilePane } from './DocumentLayoutPaneTabs';
import {
  DocumentLayoutSidePanel,
  type LayoutSideTab,
  overlayRegionById,
} from './DocumentLayoutSidePanel';
import { DocumentLayoutTextStage } from './DocumentLayoutTextStage';
import { DocumentLayoutViewerToolbar, type LeftDocumentMode } from './DocumentLayoutViewerToolbar';
import { DocumentLayoutWorkspaceRibbons } from './DocumentLayoutWorkspaceRibbons';
import { type DocumentSelectionDraft } from './DocumentSelectionLayer';
import {
  DocumentToolRail,
  type DocumentEditorTool,
  selectionToolFromEditorTool,
} from './DocumentToolRail';
import type { TableGalleryPick } from './DocumentTableGallery';
import { ExtractedLayoutHtmlFrame, type LayoutIrZoomStep } from './ExtractedLayoutHtmlFrame';
import { type PdfLayoutOverlay } from './PdfViewer';
import { TableOverlayCellBridge } from './table/TableOverlayCellBridge';
import { TableStructureEditorProvider } from './table/TableStructureEditorContext';
import { useDocumentLayoutPositionEdit } from './useDocumentLayoutPositionEdit';
import { useDocumentLayoutWorkspaceKeyboard } from './useDocumentLayoutWorkspaceKeyboard';
import { useLayoutFieldCatalog } from './useLayoutFieldCatalog';

const CORRECTION_SHEET_MAX_WIDTH_PX = 1023;

interface DocumentLayoutWorkspaceProps {
  doc: DocumentDto;
  previewData: ArrayBuffer | null;
  previewLoading: boolean;
  previewUnavailable: boolean;
  blocks: ExtractionBlock[];
  fields: ExtractedField[];
  heuristicSuggestions?: { key: string; value: string }[];
  highlightBlocks: ExtractionBlock[];
  viewerPage: number;
  activeBlockIndex: number | null;
  knownFieldKeys: Set<string>;
  fieldLabelForKey: (key: string) => string;
  onViewerPageChange: (page: number) => void;
  onActiveBlockIndexChange: (index: number | null) => void;
  onHighlightBlocks: (blocks: ExtractionBlock[]) => void;
  onBlocksChange: (blocks: ExtractionBlock[]) => void;
  onAcceptFieldSuggestion: (key: string, value: string) => void;
  onRejectFieldSuggestion?: (key: string, value: string) => void;
  rejectedSuggestionIdentities?: ReadonlySet<string>;
  /** Saves a typed field value (recorded as a correction). */
  onSaveFieldValue?: (key: string, value: string) => void;
  onFieldsChange?: (fields: ExtractedField[]) => void;
  recognizedCatalog?: RecognizedFieldDefinitionDto[];
  editMode: boolean;
  onEditModeChange: (edit: boolean) => void;
  blocksDirty: boolean;
  saving: boolean;
  onSaveBlocks: () => void;
  requeueBusy?: boolean;
  onRequeueExtraction?: () => void;
  textEditOpen: boolean;
  onTextEditOpenChange: (open: boolean) => void;
  showTechnicalDetails?: boolean;
  layoutSideTab: LayoutSideTab;
  onLayoutSideTabChange: (tab: LayoutSideTab) => void;
  onCorrectionSheetOpenChange?: (open: boolean) => void;
  /** Selected table owns the in-ribbon gallery (hides Felder/Labels gallery). */
  onTableEditorOpenChange?: (open: boolean) => void;
  /** Primary structuring mode. Text shows the text stage; layout shows region tools. */
  structuringPrimary?: StructuringPrimary | null;
  onStructuringPrimaryChange?: (primary: StructuringPrimary) => void;
  /** When set, open the field bounding-box editor for this key. */
  positionEditFieldKey?: string | null;
  onPositionEditHandled?: () => void;
  /** Value correction belongs in the Strukturieren workbench — redirect from Layout Felder. */
  onRequestFieldValueEdit?: (fieldKey: string) => void;
}

export function DocumentLayoutWorkspace({
  doc,
  previewData,
  previewLoading,
  previewUnavailable,
  blocks,
  fields,
  heuristicSuggestions = [],
  highlightBlocks,
  viewerPage,
  activeBlockIndex,
  knownFieldKeys,
  fieldLabelForKey,
  onViewerPageChange,
  onActiveBlockIndexChange,
  onHighlightBlocks,
  onBlocksChange,
  onAcceptFieldSuggestion,
  onRejectFieldSuggestion,
  rejectedSuggestionIdentities,
  onSaveFieldValue,
  onFieldsChange,
  recognizedCatalog = [],
  editMode,
  onEditModeChange,
  blocksDirty,
  saving,
  onSaveBlocks,
  requeueBusy = false,
  onRequeueExtraction,
  textEditOpen,
  onTextEditOpenChange,
  showTechnicalDetails = false,
  layoutSideTab,
  onLayoutSideTabChange,
  onCorrectionSheetOpenChange,
  onTableEditorOpenChange,
  structuringPrimary = null,
  onStructuringPrimaryChange,
  positionEditFieldKey = null,
  onPositionEditHandled,
  onRequestFieldValueEdit,
}: DocumentLayoutWorkspaceProps) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const correctionSheetViewport = useViewportMaxWidth(CORRECTION_SHEET_MAX_WIDTH_PX);
  const layoutIrAvailable = doc.extraction?.layoutIrAvailable === true;
  const layoutIrPages = doc.extraction?.layoutIrPages;
  const { layoutIr, state: layoutIrState } = useDocumentLayoutIr(
    doc.id,
    layoutIrAvailable,
    layoutIrPages
  );

  const featureFlags = useFeatureFlags();
  const layoutAdvancedEnabled = featureFlags.layoutReconstructionCompare;

  const [leftMode, setLeftMode] = useState<LeftDocumentMode>('original');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [advancedView, setAdvancedView] = useState<AdvancedViewerMode>('reconstruction');
  const [overlayEnabled, setOverlayEnabled] = useState(true);
  const { rotationForPage, rotatePageClockwise, byPage } = useDocumentPageTransforms(doc.id);
  const displayRotationDeg = rotationForPage(viewerPage);
  const rotateClockwise = useCallback(() => {
    void rotatePageClockwise(viewerPage).then(() => {
      // toast is optional; keep UI snappy
    });
  }, [rotatePageClockwise, viewerPage]);
  const [bboxEditRect, setBboxEditRect] = useState<{
    page: number;
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  } | null>(null);
  const [tableOverlayOpen, setTableOverlayOpen] = useState(false);
  const [tableOverlayCell, setTableOverlayCell] = useState<{ row: number; col: number } | null>(
    null
  );
  const [tableOverlayCellExtend, setTableOverlayCellExtend] = useState(false);
  const [tableGuidesInteractive, setTableGuidesInteractive] = useState(false);
  const [tableRedetectBusy, setTableRedetectBusy] = useState(false);

  const [activeOverlayId, setActiveOverlayId] = useState<string | null>(null);
  const [hoverOverlay, setHoverOverlay] = useState<PdfLayoutOverlay | null>(null);
  const [layoutZoom, setLayoutZoom] = useState<LayoutIrZoomStep>(100);
  const dismissedSuggestions = useMemo(
    () => new Set(rejectedSuggestionIdentities ?? []),
    [rejectedSuggestionIdentities]
  );
  const [editorTool, setEditorTool] = useState<DocumentEditorTool>('select');
  const selectionTool = selectionToolFromEditorTool(editorTool);
  const setSelectionTool = useCallback(
    (
      tool:
        'none' | 'text' | 'rect' | ((prev: 'none' | 'text' | 'rect') => 'none' | 'text' | 'rect')
    ) => {
      setEditorTool((current) => {
        const currentSel = selectionToolFromEditorTool(current);
        const next = typeof tool === 'function' ? tool(currentSel) : tool;
        switch (next) {
          case 'text':
            return 'text';
          case 'rect':
            return current === 'table' ? 'table' : 'box';
          case 'none':
            return 'select';
          default: {
            const never: never = next;
            return never;
          }
        }
      });
    },
    []
  );
  const [selectionDraft, setSelectionDraft] = useState<DocumentSelectionDraft | null>(null);
  const [reanchorFieldKey, setReanchorFieldKey] = useState<string | null>(null);
  const [selectedFieldKey, setSelectedFieldKey] = useState<string | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [layoutPanelOpen, setLayoutPanelOpen] = useState(false);

  /** Changes whenever the stored layout IR can have changed (reprocess finished, status flip). */
  const layoutIrRevision = `${doc.status}:${doc.updatedAt}:${String(layoutIrAvailable)}`;
  const { layoutTokens, fieldRegions, tableRegions, refreshRegions } = useDocumentRegionLayers(
    doc.id,
    viewerPage,
    layoutIrRevision
  );
  useDocumentLayoutPositionEdit(
    positionEditFieldKey,
    fieldRegions,
    onViewerPageChange,
    onPositionEditHandled,
    setReanchorFieldKey,
    setSelectionTool,
    setSelectedFieldKey,
    setBboxEditRect
  );

  const { fieldOptions, existingFieldValues } = useLayoutFieldCatalog(
    fields,
    knownFieldKeys,
    fieldLabelForKey
  );

  const highlightRegion = useCallback(
    (key: string) => {
      const region = findFieldRegion(key, fieldRegions);
      if (!region) {
        return;
      }
      setActiveOverlayId(regionFieldOverlayId(region.id));
      onViewerPageChange(region.page);
      const matched = blocks.filter(
        (block) =>
          block.page === region.page &&
          block.blockIndex != null &&
          region.blockIndexes.includes(block.blockIndex)
      );
      if (matched.length > 0) {
        onHighlightBlocks(matched);
      }
    },
    [blocks, fieldRegions, onHighlightBlocks, onViewerPageChange]
  );

  const confirmField = useCallback(
    (key: string, value: string) => {
      void confirmDocumentField(doc.id, key, value)
        .then(() => {
          if (onSaveFieldValue) {
            onSaveFieldValue(key, value);
          } else {
            onFieldsChange?.(withSavedFieldValue(fields, key, value));
          }
          toast.success(t('documents.fieldConfirmedToast'));
          highlightRegion(key);
        })
        .catch((err: unknown) => {
          toast.error(formatUserFacingError(err, 'errors.generic'));
        });
    },
    [doc.id, fields, highlightRegion, onFieldsChange, onSaveFieldValue, t, toast]
  );

  // Tables edit in the ribbon gallery — never a bottom sheet competing with the PDF.
  const tableSheetOpen = false;
  const correctionSheetOpen = Boolean(correctionSheetViewport && selectedFieldKey);
  const mobilePane = useLayoutMobilePane(correctionSheetOpen);
  const fieldMarking = useDocumentFieldMarking({
    setReanchorFieldKey,
    setSelectionDraft,
    setSelectionTool,
    highlightRegion,
    sheetFieldKey: selectedFieldKey,
    closeSheet: () => {
      setSelectedFieldKey(null);
    },
    onSaveFieldValue,
    revealViewer: mobilePane.showDocument,
  });

  const selectField = useCallback(
    (key: string) => {
      setSelectedFieldKey(key);
      highlightRegion(key);
      onLayoutSideTabChange('fields');
    },
    [highlightRegion, onLayoutSideTabChange]
  );

  useEffect(() => {
    onCorrectionSheetOpenChange?.(correctionSheetOpen);
    return () => {
      onCorrectionSheetOpenChange?.(false);
    };
  }, [correctionSheetOpen, onCorrectionSheetOpenChange]);

  useEffect(() => {
    onTableEditorOpenChange?.(selectedTableId != null);
    return () => {
      onTableEditorOpenChange?.(false);
    };
  }, [onTableEditorOpenChange, selectedTableId]);

  const runFieldCorrection = useCallback(
    async (body: ApplyFieldCorrectionRequest, successMessage: string) => {
      const result = await applyDocumentFieldCorrection(doc.id, body);
      await refreshRegions();
      if (result?.region?.field) {
        const nextValue =
          result.correction?.newValue ??
          result.region.field.valueOverride ??
          selectionDraft?.text ??
          '';
        const fieldKey = result.region.field.fieldKey;
        setSelectedFieldKey(fieldKey);
        setActiveOverlayId(regionFieldOverlayId(result.region.id));
        const existing = fields.find((field) => field.key === fieldKey);
        const savedValue = nextValue || existing?.value || '';
        if (onSaveFieldValue) {
          onSaveFieldValue(fieldKey, savedValue);
        } else if (onFieldsChange) {
          onFieldsChange(withSavedFieldValue(fields, fieldKey, savedValue));
        }
      }
      if (result?.correction) {
        const correctionId = result.correction.id;
        toast.success(successMessage, {
          undo: () => {
            void withdrawDocumentFieldCorrection(doc.id, correctionId)
              .then(() => refreshRegions())
              .catch((err: unknown) => {
                toast.error(formatUserFacingError(err, 'errors.generic'));
              });
          },
        });
      }
      setSelectionDraft(null);
      setSelectionTool('none');
      setReanchorFieldKey(null);
    },
    [doc.id, fields, onFieldsChange, onSaveFieldValue, refreshRegions, selectionDraft?.text, toast]
  );

  const runTableCorrection = useCallback(
    async (body: ApplyTableCorrectionRequest, successMessage: string) => {
      const result = await applyDocumentTableCorrection(doc.id, body);
      await refreshRegions();
      if (result?.region?.id) {
        setSelectedTableId(result.region.id);
        setSelectedFieldKey(null);
        setActiveOverlayId(regionTableOverlayId(result.region.id));
        setTableOverlayOpen(true);
        setTableOverlayCell(null);
        setLayoutPanelOpen(false);
        onLayoutSideTabChange('tables');
      }
      if (result?.noChange) {
        // Same frame + same tokens → identical grid. Tell the operator why nothing moved.
        toast.success(
          body.op === 'create'
            ? t('tableLayouts.redetectUnchanged')
            : t('tableLayouts.correctionUnchanged')
        );
      } else if (result?.correction) {
        const correctionId = result.correction.id;
        const table = result.region?.table;
        const withSize =
          body.op === 'create' && table
            ? t('tableLayouts.redetectDone', {
                rows: Math.max(1, table.rules.filter((rule) => rule.axis === 'row').length - 1),
                cols: Math.max(1, table.rules.filter((rule) => rule.axis === 'col').length - 1),
              })
            : successMessage;
        toast.success(withSize, {
          undo: () => {
            void withdrawDocumentTableCorrection(doc.id, correctionId)
              .then(() => refreshRegions())
              .catch((err: unknown) => {
                toast.error(formatUserFacingError(err, 'errors.generic'));
              });
          },
        });
      }
      setSelectionDraft(null);
      setSelectionTool('none');
      return result;
    },
    [doc.id, onLayoutSideTabChange, refreshRegions, t, toast]
  );

  const submitTableCorrection = useCallback(
    (body: ApplyTableCorrectionRequest, message = t('documents.tableCorrectionSaved')) => {
      runTableCorrection(body, message).catch((err: unknown) => {
        toast.error(formatUserFacingError(err, 'errors.generic'));
      });
    },
    [runTableCorrection, t, toast]
  );

  const applyTableLayoutChoice = (regionId: string, choice: TableStructureChoice) => {
    submitTableCorrection(
      { id: crypto.randomUUID(), op: 'set_headers', beforeRegionId: regionId, ...choice },
      t('tableLayouts.applied')
    );
  };

  const layoutPageCount = layoutIr?.pages.length ?? layoutIrPages?.length ?? 1;
  const { metricsByPage, metrics: compareMetrics } = useLayoutCompare(
    doc.id,
    layoutAdvancedEnabled && layoutIrAvailable && Boolean(doc.id),
    layoutPageCount,
    viewerPage,
    false
  );
  const ssimFloor = compareMetrics?.ssimFloor ?? 0.96;
  const qualityTone = reconstructionQualityTone(metricsByPage, ssimFloor);
  const qualityReviewPage = firstPageBelowSsimFloor(metricsByPage, ssimFloor);

  useEffect(() => {
    if (textEditOpen === (leftMode === 'text')) return;
    setLeftMode(textEditOpen ? 'text' : 'original');
    if (textEditOpen) setAdvancedOpen(false);
  }, [leftMode, textEditOpen]);

  const markTableFromSelection = useCallback(() => {
    if (reanchorFieldKey || !selectionDraft) {
      return;
    }
    submitTableCorrection({
      id: crypto.randomUUID(),
      op: 'create',
      page: selectionDraft.page,
      shape: 'rect',
      x0: selectionDraft.rect.x0,
      y0: selectionDraft.rect.y0,
      x1: selectionDraft.rect.x1,
      y1: selectionDraft.rect.y1,
      blockIndexes: selectionDraft.tokens.map((token) => token.blockIndex),
    });
  }, [reanchorFieldKey, selectionDraft, submitTableCorrection]);

  const tableDrawCommitted = useRef<string | null>(null);
  useEffect(() => {
    if (editorTool !== 'table' || reanchorFieldKey || !selectionDraft) return;
    const draftKey = `${selectionDraft.page}:${selectionDraft.rect.x0}:${selectionDraft.rect.y0}:${selectionDraft.rect.x1}:${selectionDraft.rect.y1}`;
    if (tableDrawCommitted.current === draftKey) return;
    tableDrawCommitted.current = draftKey;
    markTableFromSelection();
  }, [editorTool, markTableFromSelection, reanchorFieldKey, selectionDraft]);

  const confirmFieldFromSelection = useCallback(
    (fieldKey: string) => {
      if (!selectionDraft) {
        return;
      }
      void runFieldCorrection(
        {
          id: crypto.randomUUID(),
          op: reanchorFieldKey ? 'reanchor' : 'create',
          fieldKey,
          page: selectionDraft.page,
          shape: 'rect',
          x0: selectionDraft.rect.x0,
          y0: selectionDraft.rect.y0,
          x1: selectionDraft.rect.x1,
          y1: selectionDraft.rect.y1,
          blockIndexes: selectionDraft.tokens.map((token) => token.blockIndex),
          ...(selectionDraft.text.trim().length > 0 ? { valueOverride: selectionDraft.text } : {}),
        },
        t('documents.fieldCorrectionSaved', { name: fieldLabelForKey(fieldKey) })
      ).catch((err: unknown) => {
        toast.error(formatUserFacingError(err, 'errors.generic'));
      });
    },
    [fieldLabelForKey, reanchorFieldKey, runFieldCorrection, selectionDraft, t, toast]
  );

  const selectionFieldOptions = useMemo(
    () =>
      reanchorFieldKey
        ? [{ value: reanchorFieldKey, label: fieldLabelForKey(reanchorFieldKey) }]
        : fieldOptions,
    [fieldLabelForKey, fieldOptions, reanchorFieldKey]
  );

  const selectionMarkTableEnabled = !reanchorFieldKey && selectionDraft != null;

  const tableModeBooted = useRef(false);
  useEffect(() => {
    // Home jumps arm tools / panels; they do not become exclusive apps that disarm the rail.
    if (structuringPrimary === 'layout') {
      tableModeBooted.current = false;
      setEditorTool('box');
      setOverlayEnabled(true);
      return;
    }
    if (structuringPrimary === 'table') {
      setEditorTool('table');
      setOverlayEnabled(true);
      if (!tableModeBooted.current && tableRegions.length > 0) {
        tableModeBooted.current = true;
        const first = tableRegions[0];
        setSelectedTableId(first.id);
        setTableOverlayOpen(true);
        setActiveOverlayId(regionTableOverlayId(first.id));
        setLayoutPanelOpen(false);
        onLayoutSideTabChange('tables');
        onViewerPageChange(first.page);
      }
      return;
    }
    tableModeBooted.current = false;
    if (structuringPrimary === 'text') {
      setEditorTool('select');
      return;
    }
    if (structuringPrimary === 'fields' || structuringPrimary === 'image') {
      setEditorTool('select');
    }
  }, [onLayoutSideTabChange, onViewerPageChange, structuringPrimary, tableRegions]);

  // Rail "Tabelle": select first editable table (ribbon gallery) or leave draw-ready.
  useEffect(() => {
    if (editorTool !== 'table') return;
    if (selectedTableId != null) return;
    setOverlayEnabled(true);
    onLayoutSideTabChange('tables');
    if (tableRegions.length === 0) return;
    const first = tableRegions[0];
    setSelectedTableId(first.id);
    setSelectedFieldKey(null);
    setActiveOverlayId(regionTableOverlayId(first.id));
    setTableOverlayOpen(true);
    setLayoutPanelOpen(false);
  }, [editorTool, onLayoutSideTabChange, selectedTableId, tableRegions]);

  const setLeftDocumentMode = useCallback(
    (mode: LeftDocumentMode) => {
      setLeftMode(mode);
      if (mode === 'text') setAdvancedOpen(false);
      onTextEditOpenChange(mode === 'text');
    },
    [onTextEditOpenChange]
  );

  const frameLayoutIr =
    layoutIr ?? (layoutIrPages?.length ? layoutIrDocumentFromPageSummaries(layoutIrPages) : null);

  const overlays = useMemo(
    () => buildWorkspaceLayoutOverlays(layoutIr, tableRegions),
    [layoutIr, tableRegions]
  );
  const overlayLabels = useMemo(
    () => ({
      correctedTable: (ordinal: string) => t('documents.layoutCorrectedTableLabel', { n: ordinal }),
      detectedTable: (index: number) => t('documents.layoutTableLabel', { n: index }),
      field: fieldLabelForKey,
      unnamedField: t('documents.layoutOverlayKind.field'),
    }),
    [fieldLabelForKey, t]
  );
  const pdfOverlays = useMemo(
    () => buildWorkspacePdfOverlays(overlays, fieldRegions, overlayLabels),
    [fieldRegions, overlayLabels, overlays]
  );

  const onOverlaySelect = useCallback(
    (overlayId: string, page?: number) => {
      setActiveOverlayId(overlayId);
      const regionId = regionIdFromFieldOverlay(overlayId);
      if (regionId) {
        const fieldRegion = fieldRegions.find((item) => item.id === regionId);
        const fieldKey = fieldRegion?.field?.fieldKey;
        if (fieldKey) {
          setSelectedFieldKey(fieldKey);
          setSelectedTableId(null);
          onLayoutSideTabChange('fields');
        }
        if (fieldRegion) {
          onViewerPageChange(fieldRegion.page);
        }
        return;
      }
      const tableId = regionIdFromTableOverlay(overlayId);
      if (tableId) {
        setSelectedFieldKey(null);
        setSelectedTableId(tableId);
        setTableOverlayOpen(true);
        setTableOverlayCell(null);
        setOverlayEnabled(true);
        setLayoutPanelOpen(false);
        onLayoutSideTabChange('tables');
        setEditorTool('table');
        if (structuringPrimary !== 'table') {
          onStructuringPrimaryChange?.('table');
        }
        const tableRegion = tableRegions.find((item) => item.id === tableId);
        if (tableRegion) {
          onViewerPageChange(tableRegion.page);
        }
        return;
      }
      const region = overlayRegionById(overlays, overlayId);
      const targetPage = page ?? region?.page;
      if (targetPage) onViewerPageChange(targetPage);
      if (region?.kind === 'table') {
        // Detected (IR) tables are read-only until promoted to a corrected region.
        const cx = region.x + region.width / 2;
        const cy = region.y + region.height / 2;
        const covering = tableRegions.find(
          (item) =>
            item.page === region.page &&
            cx >= item.x0 &&
            cx <= item.x1 &&
            cy >= item.y0 &&
            cy <= item.y1
        );
        if (covering) {
          setSelectedFieldKey(null);
          setSelectedTableId(covering.id);
          setTableOverlayOpen(true);
          setTableOverlayCell(null);
          setOverlayEnabled(true);
          setLayoutPanelOpen(false);
          onLayoutSideTabChange('tables');
          setEditorTool('table');
          setActiveOverlayId(regionTableOverlayId(covering.id));
          return;
        }
        setOverlayEnabled(true);
        setLayoutPanelOpen(false);
        onLayoutSideTabChange('tables');
        setEditorTool('table');
        submitTableCorrection(
          {
            id: crypto.randomUUID(),
            op: 'create',
            page: region.page,
            shape: 'rect',
            x0: region.x,
            y0: region.y,
            x1: region.x + region.width,
            y1: region.y + region.height,
          },
          t('documents.tableCorrectionSaved')
        );
        return;
      }
      if (region?.kind === 'heading') onLayoutSideTabChange('outline');
      else if (region?.kind === 'field') onLayoutSideTabChange('fields');
      if (region?.blockIndex != null) {
        const block = blocks.find((b) => b.blockIndex === region.blockIndex);
        if (block) {
          const idx = blocks.indexOf(block);
          onActiveBlockIndexChange(idx >= 0 ? idx : null);
          onHighlightBlocks([block]);
        }
      }
    },
    [
      blocks,
      fieldRegions,
      tableRegions,
      structuringPrimary,
      submitTableCorrection,
      t,
      onActiveBlockIndexChange,
      onHighlightBlocks,
      onLayoutSideTabChange,
      onStructuringPrimaryChange,
      onViewerPageChange,
      overlays,
    ]
  );

  useDocumentLayoutWorkspaceKeyboard({
    editorTool,
    pdfOverlayCount: pdfOverlays.length,
    selectionDraft,
    reanchorFieldKey,
    selectionMarkTableEnabled,
    setActiveOverlayId,
    setSelectionDraft,
    setEditorTool,
    setReanchorFieldKey,
    setOverlayEnabled,
    markTableFromSelection,
    clearTableSelection: () => {
      setSelectedTableId(null);
      setTableOverlayOpen(false);
    },
    onReanchorEnter: () => {
      if (!selectionDraft || !reanchorFieldKey) return;
      void runFieldCorrection(
        {
          id: crypto.randomUUID(),
          op: 'reanchor',
          fieldKey: reanchorFieldKey,
          page: selectionDraft.page,
          shape: 'rect',
          x0: selectionDraft.rect.x0,
          y0: selectionDraft.rect.y0,
          x1: selectionDraft.rect.x1,
          y1: selectionDraft.rect.y1,
          blockIndexes: selectionDraft.tokens.map((token) => token.blockIndex),
          ...(selectionDraft.text.trim().length > 0 ? { valueOverride: selectionDraft.text } : {}),
        },
        t('documents.fieldCorrectionSaved', { name: fieldLabelForKey(reanchorFieldKey) })
      ).catch((err: unknown) => {
        toast.error(formatUserFacingError(err, 'errors.generic'));
      });
    },
  });

  const onPdfPageClick = useCallback(
    (page: number, nx: number, ny: number) => {
      if (overlayEnabled && overlays.length > 0) {
        const hit = hitTestLayoutOverlay(overlays, page, nx, ny);
        if (hit) {
          onOverlaySelect(hit.id, page);
          return;
        }
      }
      const index = findBlockIndexAtPoint(blocks, page, nx, ny);
      if (index < 0) return;
      const block = blocks[index];
      onActiveBlockIndexChange(index);
      onHighlightBlocks([block]);
      const irOverlay = overlayForExtractionBlock(overlays, block.blockIndex ?? index);
      if (irOverlay) setActiveOverlayId(irOverlay.id);
    },
    [blocks, onActiveBlockIndexChange, onHighlightBlocks, onOverlaySelect, overlayEnabled, overlays]
  );

  const highlights = useMemo(
    () =>
      highlightBlocks.map((b) => ({
        page: b.page,
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
      })),
    [highlightBlocks]
  );

  const pending = layoutIrAvailable && layoutIrState === 'loading';
  const showAdvancedStage = layoutAdvancedEnabled && advancedOpen && leftMode === 'original';
  const failed = doc.status === 'failed';
  const showRecovery = (failed || isExtractionPending(doc.status)) && onRequeueExtraction != null;
  const selectedField = selectedFieldKey
    ? fields.find((field) => field.key === selectedFieldKey)
    : undefined;
  const selectedRegion = selectedFieldKey
    ? findFieldRegion(selectedFieldKey, fieldRegions)
    : undefined;
  const selectedTableRegion = selectedTableId
    ? (tableRegions.find((item) => item.id === selectedTableId) ?? null)
    : null;
  const selectedTableIndex = Math.max(
    0,
    tableRegions.findIndex((item) => item.id === selectedTableId)
  );
  const tableStructureRibbonActive = selectedTableRegion != null;
  const selectionContextActive = selectionDraft != null && !tableOverlayOpen;
  // Word-style: table tools show only while the contextual Tabelle tab is active.
  // Home (Felder/Seite/Text) stays reachable without deselecting the table.
  const tableContextActive =
    tableStructureRibbonActive &&
    !selectionContextActive &&
    structuringPrimary === 'table';
  /** Table cell hit-testing must not compete with area-selection tools. */
  const selectionToolsArmed = !tableOverlayOpen ? selectionTool : 'none';

  const closeTableEditor = useCallback(() => {
    setSelectedTableId(null);
    setTableOverlayOpen(false);
    setTableOverlayCell(null);
    setTableGuidesInteractive(false);
    setActiveOverlayId(null);
  }, []);

  const selectTablePick = useCallback(
    (pick: TableGalleryPick) => {
      if (pick.kind === 'region') {
        setSelectedTableId(pick.id);
        setSelectedFieldKey(null);
        setTableOverlayOpen(true);
        setTableOverlayCell(null);
        setTableGuidesInteractive(false);
        setActiveOverlayId(regionTableOverlayId(pick.id));
        const next = tableRegions.find((item) => item.id === pick.id);
        if (next) onViewerPageChange(next.page);
        return;
      }
      onOverlaySelect(pick.id);
    },
    [onOverlaySelect, onViewerPageChange, tableRegions]
  );

  const tableGalleryPicks = useMemo((): TableGalleryPick[] => {
    const regionPicks: TableGalleryPick[] = tableRegions.map((item, ordinal) => ({
      id: item.id,
      kind: 'region',
      label: t('documents.layoutCorrectedTableLabel', { n: ordinal + 1 }),
    }));
    const detectedPicks: TableGalleryPick[] = overlays
      .filter((overlay) => overlay.kind === 'table' && !overlay.id.startsWith('region-table-'))
      .filter((overlay) => {
        const cx = overlay.x + overlay.width / 2;
        const cy = overlay.y + overlay.height / 2;
        return !tableRegions.some(
          (region) =>
            region.page === overlay.page &&
            cx >= region.x0 &&
            cx <= region.x1 &&
            cy >= region.y0 &&
            cy <= region.y1
        );
      })
      .map((overlay, ordinal) => ({
        id: overlay.id,
        kind: 'detected',
        label: t('documents.layoutTableDetectedPick', {
          n: (overlay.tableIndex ?? ordinal) + 1,
        }),
      }));
    return [...regionPicks, ...detectedPicks];
  }, [overlays, t, tableRegions]);

  const detections = useMemo(() => summarizeLayoutDetections(overlays), [overlays]);
  const pageCount = Math.max(
    layoutIrPages?.length ?? 0,
    ...blocks.map((block) => block.page),
    viewerPage,
    0
  );
  const thinPages = useMemo(() => thinOcrPages(blocks, pageCount), [blocks, pageCount]);
  const cidGarbage = useMemo(() => textHasCidGarbage(doc.extraction?.text), [doc.extraction?.text]);

  return (
    <TableStructureEditorProvider region={selectedTableRegion} active={tableStructureRibbonActive}>
      <TableOverlayCellBridge cell={tableOverlayCell} extend={tableOverlayCellExtend} />
      <div
        className={
          correctionSheetOpen
            ? 'layout-workspace layout-workspace--correction-sheet'
            : 'layout-workspace'
        }
        data-correction-sheet-viewport={correctionSheetViewport ? '1' : '0'}
        data-structuring-primary={structuringPrimary ?? ''}
        data-selected-field={selectedFieldKey ?? ''}
        data-selected-table={selectedTableId ?? ''}
        data-layout-panel={layoutPanelOpen ? '1' : '0'}
        data-mobile-pane={mobilePane.narrow ? mobilePane.pane : undefined}
      >
        {cidGarbage ? (
          <div className="cid-garbage-banner" data-testid="cid-garbage-banner" role="status">
            <p>{t('documents.cidGarbageBanner')}</p>
            {onRequeueExtraction ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={requeueBusy || doc.status === 'queued' || doc.status === 'extracting'}
                data-testid="cid-garbage-requeue"
                onClick={onRequeueExtraction}
              >
                {requeueBusy || doc.status === 'queued' || doc.status === 'extracting'
                  ? t('documents.cidGarbageRequeueBusy')
                  : t('documents.cidGarbageRequeue')}
              </button>
            ) : null}
          </div>
        ) : detections.total === 0 ? (
          <p className="struktur-detection-summary muted" data-testid="struktur-detection-summary">
            {t('documents.strukturGuide.sparse')}
            {onRequeueExtraction ? (
              <>
                {' '}
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={requeueBusy}
                  onClick={onRequeueExtraction}
                >
                  {t('documents.reprocess')}
                </button>
              </>
            ) : null}
          </p>
        ) : null}
        {mobilePane.narrow ? (
          <DocumentLayoutPaneTabs pane={mobilePane.pane} onPaneChange={mobilePane.setPane} />
        ) : null}
        <div className="layout-workspace-main">
          <Card className="preview-card preview-card-pdf layout-viewer-card">
            {showRecovery ? (
              <DocumentExtractionRecovery
                doc={doc}
                requeueBusy={requeueBusy}
                onRequeue={onRequeueExtraction}
                compact
              />
            ) : null}

            <DocumentLayoutWorkspaceRibbons
              structuringPrimary={structuringPrimary}
              blocksDirty={blocksDirty}
              saving={saving}
              editMode={editMode}
              onEditModeChange={onEditModeChange}
              onSaveBlocks={onSaveBlocks}
              hasOverlays={pdfOverlays.length > 0}
              overlayEnabled={overlayEnabled}
              onOverlayChange={setOverlayEnabled}
              selectionContextActive={selectionContextActive}
              tableContextActive={tableContextActive}
              layoutSideTab={layoutSideTab}
              layoutPanelOpen={layoutPanelOpen}
              selectionDraft={selectionDraft}
              selectionFieldOptions={selectionFieldOptions}
              existingFieldValues={existingFieldValues}
              onConfirmSelection={confirmFieldFromSelection}
              onMarkTableFromSelection={
                selectionMarkTableEnabled ? markTableFromSelection : undefined
              }
              onCancelSelection={() => {
                setSelectionDraft(null);
                setReanchorFieldKey(null);
              }}
              selectedTableRegion={selectedTableRegion}
              selectedTableIndex={selectedTableIndex}
              tablePicks={tableGalleryPicks}
              onSelectTablePick={selectTablePick}
              selectedTableCell={tableOverlayCell}
              onSaveTableCell={(row, col, text) => {
                if (!selectedTableRegion) return;
                submitTableCorrection({
                  id: crypto.randomUUID(),
                  op: 'edit_cell',
                  beforeRegionId: selectedTableRegion.id,
                  cell: { row, col, text },
                });
              }}
              onTableLayoutApply={(choice) => {
                if (!selectedTableRegion) return;
                applyTableLayoutChoice(selectedTableRegion.id, choice);
              }}
              onRedetectTable={() => {
                if (!selectedTableRegion || tableRedetectBusy) return;
                setTableRedetectBusy(true);
                void runTableCorrection(
                  {
                    id: crypto.randomUUID(),
                    op: 'create',
                    beforeRegionId: selectedTableRegion.id,
                    page: selectedTableRegion.page,
                    shape: 'rect',
                    x0: selectedTableRegion.x0,
                    y0: selectedTableRegion.y0,
                    x1: selectedTableRegion.x1,
                    y1: selectedTableRegion.y1,
                  },
                  t('tableLayouts.redetectGrid')
                )
                  .catch((err: unknown) => {
                    toast.error(formatUserFacingError(err, 'errors.generic'));
                  })
                  .finally(() => {
                    setTableRedetectBusy(false);
                  });
              }}
              onDeleteTable={() => {
                if (!selectedTableRegion) return;
                if (!window.confirm(t('documents.layoutTableDeleteConfirm'))) return;
                const regionId = selectedTableRegion.id;
                closeTableEditor();
                submitTableCorrection(
                  {
                    id: crypto.randomUUID(),
                    op: 'remove',
                    beforeRegionId: regionId,
                  },
                  t('documents.layoutTableDeleted')
                );
              }}
              onCloseTableEditor={closeTableEditor}
              onRequeueExtraction={onRequeueExtraction}
              requeueBusy={requeueBusy}
              redetectBusy={tableRedetectBusy}
              tableGuidesInteractive={tableGuidesInteractive}
              onTableGuidesInteractiveChange={setTableGuidesInteractive}
              tableRegions={tableRegions}
              setSelectedTableId={setSelectedTableId}
              setSelectedFieldKey={setSelectedFieldKey}
              setActiveOverlayId={setActiveOverlayId}
              setTableOverlayOpen={setTableOverlayOpen}
              onLayoutSideTabChange={onLayoutSideTabChange}
              setLayoutPanelOpen={setLayoutPanelOpen}
              onStructuringPrimaryChange={onStructuringPrimaryChange}
            />
            <DocumentLayoutViewerToolbar
              showTechnicalDetails={showTechnicalDetails}
              qualityTone={qualityTone}
              qualityPage={qualityReviewPage ?? viewerPage}
              pageLabel={
                pageCount > 0
                  ? t('documents.pdfPageOf', { current: viewerPage, total: pageCount })
                  : undefined
              }
              leftMode={leftMode}
              onLeftModeChange={setLeftDocumentMode}
              zoom={layoutZoom}
              onZoomChange={setLayoutZoom}
              onRotate={leftMode === 'original' && !showAdvancedStage ? rotateClockwise : undefined}
            />

            <DocumentFieldMarkHint
              fieldKey={reanchorFieldKey}
              fieldLabelForKey={fieldLabelForKey}
              selectionTool={selectionTool}
              hasDraft={selectionDraft !== null}
              onCancel={fieldMarking.cancelMarkingField}
            />
            <div className="layout-viewer-with-rail">
              {leftMode === 'original' ? (
                <DocumentToolRail value={editorTool} onChange={setEditorTool} />
              ) : null}
              <div
                className="layout-viewer-stage"
                data-testid="layout-viewer-stage"
                data-selection-tool={selectionToolsArmed}
                data-table-overlay={tableOverlayOpen ? '1' : '0'}
                data-field-bbox={bboxEditRect ? '1' : '0'}
                data-editor-tool={editorTool}
                ref={fieldMarking.viewerStageRef}
              >
                {leftMode === 'text' ? (
                  <DocumentLayoutTextStage
                    documentId={doc.id}
                    fullText={doc.extraction?.text ?? ''}
                    layoutIrAvailable={layoutIrAvailable}
                    layoutIrDocument={layoutIr}
                    layoutIrPages={layoutIrPages}
                    blocks={blocks}
                    viewerPage={viewerPage}
                    activeBlockIndex={activeBlockIndex}
                    editMode={editMode}
                    onViewerPageChange={onViewerPageChange}
                    onHighlightBlocks={onHighlightBlocks}
                    onBlocksChange={onBlocksChange}
                    onActiveBlockIndexChange={onActiveBlockIndexChange}
                    documentTitle={doc.title || doc.filename}
                    blocksDirty={blocksDirty}
                    saving={saving}
                    onSaveBlocks={onSaveBlocks}
                    thinPages={thinPages}
                    requeueBusy={requeueBusy}
                    onRequeueExtraction={onRequeueExtraction}
                  />
                ) : showAdvancedStage && advancedView === 'compare' && doc.id ? (
                  <DocumentLayoutCompareView
                    documentId={doc.id}
                    pageCount={layoutPageCount}
                    activePage={viewerPage}
                    onPageChange={onViewerPageChange}
                    showTechnicalDetails={showTechnicalDetails}
                  />
                ) : showAdvancedStage &&
                  advancedView === 'reconstruction' &&
                  frameLayoutIr &&
                  doc.id ? (
                  <ExtractedLayoutHtmlFrame
                    documentId={doc.id}
                    layoutIr={frameLayoutIr}
                    activePage={viewerPage}
                    pageSynced
                    pageCount={layoutPageCount}
                    zoom={layoutZoom}
                    requeueBusy={requeueBusy}
                    onRequeueExtraction={onRequeueExtraction}
                    suspendHtmlFetch={pending}
                  />
                ) : (
                  <DocumentLayoutOriginalStage
                    previewUnavailable={previewUnavailable}
                    previewLoading={previewLoading}
                    previewData={previewData}
                    highlights={highlights}
                    pdfOverlays={pdfOverlays}
                    overlayEnabled={overlayEnabled && !tableOverlayOpen}
                    activeOverlayId={activeOverlayId}
                    onOverlaySelect={(id) => {
                      onOverlaySelect(id);
                    }}
                    onOverlayHover={setHoverOverlay}
                    onOverlayClear={() => {
                      setActiveOverlayId(null);
                    }}
                    zoomPercent={layoutZoom}
                    viewerPage={viewerPage}
                    onViewerPageChange={onViewerPageChange}
                    onPageClick={selectionToolsArmed === 'none' ? onPdfPageClick : undefined}
                    displayRotationDeg={displayRotationDeg}
                    pageRotations={byPage}
                    showSelectionLayer={!showAdvancedStage}
                    selectionTool={selectionToolsArmed}
                    layoutTokens={layoutTokens}
                    onSelectionDraft={setSelectionDraft}
                    bboxEdit={bboxEditRect}
                    onBboxCancel={() => {
                      setBboxEditRect(null);
                    }}
                    onBboxCommit={(rect) => {
                      const fieldKey = selectedFieldKey ?? reanchorFieldKey;
                      if (!fieldKey || !bboxEditRect) {
                        setBboxEditRect(null);
                        return;
                      }
                      void runFieldCorrection(
                        {
                          id: crypto.randomUUID(),
                          op: 'reanchor',
                          fieldKey,
                          page: bboxEditRect.page,
                          shape: 'rect',
                          x0: rect.x0,
                          y0: rect.y0,
                          x1: rect.x1,
                          y1: rect.y1,
                        },
                        t('documents.fieldCorrectionSaved', { name: fieldLabelForKey(fieldKey) })
                      )
                        .then(() => {
                          setBboxEditRect(null);
                        })
                        .catch((err: unknown) => {
                          toast.error(formatUserFacingError(err, 'errors.generic'));
                        });
                    }}
                    tableOverlayOpen={tableOverlayOpen}
                    tableRegions={tableRegions}
                    selectedTableId={selectedTableId}
                    tableSelectedCell={tableOverlayCell}
                    onTableSelectCell={(cell, opts) => {
                      setTableOverlayCell(cell);
                      setTableOverlayCellExtend(Boolean(opts?.extend));
                    }}
                    onTableClose={() => {
                      setTableOverlayOpen(false);
                    }}
                    onTableBoundsCommit={(region, rect) => {
                      // Re-create from the drawn frame so row/col rules are inferred again.
                      submitTableCorrection(
                        {
                          id: crypto.randomUUID(),
                          op: 'create',
                          beforeRegionId: region.id,
                          page: region.page,
                          shape: 'rect',
                          x0: rect.x0,
                          y0: rect.y0,
                          x1: rect.x1,
                          y1: rect.y1,
                          blockIndexes: region.blockIndexes,
                        },
                        t('tableLayouts.saveBounds')
                      );
                    }}
                    onTableRulesCommit={(region, commit) => {
                      submitTableCorrection(
                        {
                          id: crypto.randomUUID(),
                          op: 'set_headers',
                          beforeRegionId: region.id,
                          rules: commit.rules,
                          ...(commit.cells ? { cells: commit.cells } : {}),
                          ...(commit.merges ? { merges: commit.merges } : {}),
                          ...(commit.rowRoles ? { rowRoles: commit.rowRoles } : {}),
                        },
                        t('tableLayouts.guidesSaved')
                      );
                    }}
                    onTableRedetect={
                      selectedTableId
                        ? () => {
                            const region = tableRegions.find((item) => item.id === selectedTableId);
                            if (!region) return;
                            submitTableCorrection(
                              {
                                id: crypto.randomUUID(),
                                op: 'create',
                                beforeRegionId: region.id,
                                page: region.page,
                                shape: 'rect',
                                x0: region.x0,
                                y0: region.y0,
                                x1: region.x1,
                                y1: region.y1,
                                blockIndexes: region.blockIndexes,
                              },
                              t('tableLayouts.redetectGrid')
                            );
                          }
                        : undefined
                    }
                    tableChromeInRibbon={tableOverlayOpen}
                    tableGuidesInteractive={tableGuidesInteractive}
                    selectionDraft={selectionDraft}
                    fieldOptions={selectionFieldOptions}
                    existingFieldValues={existingFieldValues}
                    onMarkTable={selectionMarkTableEnabled ? markTableFromSelection : undefined}
                    onConfirmField={confirmFieldFromSelection}
                    onCancelDraft={() => {
                      setSelectionDraft(null);
                      setReanchorFieldKey(null);
                    }}
                    hoverOverlay={hoverOverlay}
                    showHover={Boolean(hoverOverlay && overlayEnabled)}
                  />
                )}
              </div>
            </div>

            {layoutAdvancedEnabled ? (
              <DocumentLayoutAdvancedPanel
                advancedOpen={advancedOpen}
                onAdvancedOpenChange={setAdvancedOpen}
                advancedView={advancedView}
                onAdvancedViewChange={setAdvancedView}
                onRevealOriginalMode={() => {
                  setLeftDocumentMode('original');
                }}
                documentId={doc.id}
                documentTitle={doc.title || doc.filename}
                hasLayoutIr={Boolean(layoutIr?.pages.length)}
                blocks={blocks}
              />
            ) : null}
          </Card>
        </div>

        {layoutPanelOpen && frameLayoutIr ? (
          <DocumentLayoutSidePanel
            layoutIr={frameLayoutIr}
            fields={fields}
            knownFieldKeys={knownFieldKeys}
            fieldLabelForKey={fieldLabelForKey}
            activeTab={layoutSideTab}
            hideTablist
            preferRibbonTools={false}
            onTabChange={(tab) => {
              onLayoutSideTabChange(tab);
              setLayoutPanelOpen(true);
              if (tab === 'tables' && tableRegions.length > 0 && !selectedTableId) {
                const first = tableRegions[0];
                setSelectedTableId(first.id);
                setSelectedFieldKey(null);
                setActiveOverlayId(regionTableOverlayId(first.id));
              }
              if (tab !== 'tables') {
                setSelectedTableId(null);
                setTableOverlayOpen(false);
              }
            }}
            activeOverlayId={activeOverlayId}
            selectedTableId={selectedTableId}
            onOverlaySelect={onOverlaySelect}
            onAcceptSuggestion={(key, value) => {
              onAcceptFieldSuggestion(key, value);
            }}
            onDismissSuggestion={(key, value) => {
              onRejectFieldSuggestion?.(key, value);
            }}
            dismissedSuggestions={dismissedSuggestions}
            heuristicSuggestions={heuristicSuggestions}
            recognizedCatalog={recognizedCatalog}
            fieldRegions={fieldRegions}
            tableRegions={tableRegions}
            onTableRedetect={(regionId) => {
              const region = tableRegions.find((item) => item.id === regionId);
              if (!region) return;
              setSelectedTableId(regionId);
              setTableOverlayOpen(false);
              onViewerPageChange(region.page);
              submitTableCorrection(
                {
                  id: crypto.randomUUID(),
                  op: 'create',
                  beforeRegionId: region.id,
                  page: region.page,
                  shape: 'rect',
                  x0: region.x0,
                  y0: region.y0,
                  x1: region.x1,
                  y1: region.y1,
                  blockIndexes: region.blockIndexes,
                },
                t('tableLayouts.redetectGrid')
              );
            }}
            onTableLayoutApply={applyTableLayoutChoice}
            onTableCellChange={(regionId, row, col, text) => {
              submitTableCorrection({
                id: crypto.randomUUID(),
                op: 'edit_cell',
                beforeRegionId: regionId,
                cell: { row, col, text },
              });
            }}
            onConfirmField={confirmField}
            onCorrectField={onRequestFieldValueEdit ?? fieldMarking.startMarkingField}
            onSaveFieldValue={onSaveFieldValue}
            onHighlightField={highlightRegion}
            onSelectField={selectField}
            hideInlineFieldList={Boolean(correctionSheetViewport && selectedFieldKey)}
            hideInlineTableList={tableSheetOpen}
          />
        ) : layoutPanelOpen ? (
          <aside className="layout-side-panel layout-side-panel-loading">
            <p className="muted">{t('documents.layoutIrLoading')}</p>
          </aside>
        ) : null}
        <DocumentLayoutCorrectionSheets
          enabled={correctionSheetViewport}
          selectedFieldKey={selectedFieldKey}
          selectedField={selectedField}
          fieldName={selectedFieldKey ? fieldLabelForKey(selectedFieldKey) : ''}
          sourceLabel={
            selectedRegion ? sourceChipPageLabel(selectedRegion.page, i18n.language) : undefined
          }
          onCloseField={() => {
            setSelectedFieldKey(null);
          }}
          onConfirmField={
            selectedField
              ? () => {
                  confirmField(selectedField.key, selectedField.value);
                  setSelectedFieldKey(null);
                }
              : undefined
          }
          onCorrectField={fieldMarking.sheetMarkInDocument}
          onSaveFieldValue={fieldMarking.sheetSaveValue}
          onSourceClick={
            selectedFieldKey
              ? () => {
                  highlightRegion(selectedFieldKey);
                }
              : undefined
          }
          selectedTableId={selectedTableId}
          tableRegions={tableRegions}
          onCloseTable={() => {
            setSelectedTableId(null);
          }}
          onSelectTableOverlay={setActiveOverlayId}
          onTableLayoutApply={
            selectedTableId
              ? (choice) => {
                  applyTableLayoutChoice(selectedTableId, choice);
                }
              : undefined
          }
          onTableCellChange={
            selectedTableId
              ? (row, col, text) => {
                  submitTableCorrection({
                    id: crypto.randomUUID(),
                    op: 'edit_cell',
                    beforeRegionId: selectedTableId,
                    cell: { row, col, text },
                  });
                }
              : undefined
          }
        />
      </div>
    </TableStructureEditorProvider>
  );
}
