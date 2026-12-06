// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentRegionDto } from '@docuvate/contracts';

import type { StructuringPrimary } from '../../lib/structuringRibbon';
import type { TableStructureChoice } from '../../lib/tableLayouts';
import { regionTableOverlayId } from '../../lib/workspacePdfOverlays';
import type { ComboboxOption } from '../ui/Combobox';
import type { LayoutSideTab } from './DocumentLayoutSidePanel';
import type { TableGalleryPick } from './DocumentTableGallery';
import type { DocumentSelectionDraft } from './DocumentSelectionLayer';
import { LayoutSidePanelRibbon } from './LayoutSidePanelRibbon';
import { SelectionContextRibbon } from './SelectionContextRibbon';
import { StructuringContextRibbon } from './StructuringContextRibbon';
import { TableContextRibbon } from './TableContextRibbon';

interface DocumentLayoutWorkspaceRibbonsProps {
  structuringPrimary: StructuringPrimary | null | undefined;
  blocksDirty: boolean;
  saving: boolean;
  editMode: boolean;
  onEditModeChange: (next: boolean) => void;
  onSaveBlocks: () => void;
  hasOverlays: boolean;
  overlayEnabled: boolean;
  onOverlayChange: (enabled: boolean) => void;
  selectionContextActive: boolean;
  tableContextActive: boolean;
  layoutSideTab: LayoutSideTab;
  layoutPanelOpen: boolean;
  selectionDraft: DocumentSelectionDraft | null;
  selectionFieldOptions: ComboboxOption[];
  existingFieldValues: ReadonlyMap<string, string>;
  onConfirmSelection: (key: string) => void;
  onMarkTableFromSelection: (() => void) | undefined;
  onCancelSelection: () => void;
  selectedTableRegion: DocumentRegionDto | null;
  selectedTableIndex: number;
  tablePicks: readonly TableGalleryPick[];
  onSelectTablePick: (pick: TableGalleryPick) => void;
  selectedTableCell: { row: number; col: number } | null;
  onSaveTableCell: (row: number, col: number, text: string) => void;
  onTableLayoutApply: (choice: TableStructureChoice) => void;
  onRedetectTable: () => void;
  redetectBusy?: boolean;
  onDeleteTable: () => void;
  onCloseTableEditor: () => void;
  onRequeueExtraction?: () => void;
  requeueBusy?: boolean;
  tableGuidesInteractive: boolean;
  onTableGuidesInteractiveChange: (next: boolean) => void;
  tableRegions: readonly DocumentRegionDto[];
  setSelectedTableId: (id: string | null) => void;
  setSelectedFieldKey: (key: string | null) => void;
  setActiveOverlayId: (id: string | null) => void;
  setTableOverlayOpen: (open: boolean) => void;
  onLayoutSideTabChange: (tab: LayoutSideTab) => void;
  setLayoutPanelOpen: (open: boolean) => void;
  onStructuringPrimaryChange?: (primary: StructuringPrimary) => void;
}

/** Context-row portals: overlay/text verbs, structure panel, selection, table object tools. */
export function DocumentLayoutWorkspaceRibbons(props: DocumentLayoutWorkspaceRibbonsProps) {
  const {
    structuringPrimary,
    blocksDirty,
    saving,
    editMode,
    onEditModeChange,
    onSaveBlocks,
    hasOverlays,
    overlayEnabled,
    onOverlayChange,
    selectionContextActive,
    tableContextActive,
    layoutSideTab,
    layoutPanelOpen,
    selectionDraft,
    selectionFieldOptions,
    existingFieldValues,
    onConfirmSelection,
    onMarkTableFromSelection,
    onCancelSelection,
    selectedTableRegion,
    selectedTableIndex,
    tablePicks,
    onSelectTablePick,
    selectedTableCell,
    onSaveTableCell,
    onTableLayoutApply,
    onRedetectTable,
    redetectBusy = false,
    onDeleteTable,
    onCloseTableEditor,
    onRequeueExtraction,
    requeueBusy = false,
    tableGuidesInteractive,
    onTableGuidesInteractiveChange,
    tableRegions,
    setSelectedTableId,
    setSelectedFieldKey,
    setActiveOverlayId,
    setTableOverlayOpen,
    onLayoutSideTabChange,
    setLayoutPanelOpen,
    onStructuringPrimaryChange,
  } = props;

  const layoutSelectionDraft = selectionContextActive ? selectionDraft : null;

  return (
    <>
      <StructuringContextRibbon
        primary={structuringPrimary ?? null}
        textDirty={blocksDirty}
        saving={saving}
        editMode={editMode}
        onEditModeChange={onEditModeChange}
        onSaveText={onSaveBlocks}
        paused={selectionContextActive || tableContextActive}
      />
      <LayoutSidePanelRibbon
        activeTab={layoutSideTab}
        open={layoutPanelOpen}
        paused={selectionContextActive || tableContextActive}
        hasOverlays={hasOverlays}
        overlayEnabled={overlayEnabled}
        onOverlayChange={onOverlayChange}
        onOpenTab={(tab) => {
          onLayoutSideTabChange(tab);
          if (tab === 'tables') {
            setTableOverlayOpen(true);
            if (tableRegions.length > 0) {
              const first = tableRegions[0];
              if (!selectedTableRegion) {
                setSelectedTableId(first.id);
                setSelectedFieldKey(null);
                setActiveOverlayId(regionTableOverlayId(first.id));
              }
              setLayoutPanelOpen(false);
              onStructuringPrimaryChange?.('table');
              return;
            }
            setLayoutPanelOpen(true);
            return;
          }
          setLayoutPanelOpen(true);
          setSelectedTableId(null);
          setTableOverlayOpen(false);
        }}
        onClose={() => {
          setLayoutPanelOpen(false);
        }}
      />
      {layoutSelectionDraft ? (
        <SelectionContextRibbon
          draft={layoutSelectionDraft}
          fieldOptions={selectionFieldOptions}
          existingFieldValues={existingFieldValues}
          onConfirm={onConfirmSelection}
          onMarkTable={onMarkTableFromSelection}
          onCancel={onCancelSelection}
        />
      ) : null}
      {tableContextActive && selectedTableRegion ? (
        <TableContextRibbon
          region={selectedTableRegion}
          index={selectedTableIndex}
          picks={tablePicks}
          onSelectPick={onSelectTablePick}
          selectedCell={selectedTableCell}
          onSaveCell={onSaveTableCell}
          onLayoutApply={onTableLayoutApply}
          onRedetect={onRedetectTable}
          redetectBusy={redetectBusy}
          onDelete={onDeleteTable}
          onClose={onCloseTableEditor}
          onRequeueExtraction={onRequeueExtraction}
          requeueBusy={requeueBusy}
          guidesInteractive={tableGuidesInteractive}
          onGuidesInteractiveChange={onTableGuidesInteractiveChange}
        />
      ) : null}
    </>
  );
}
