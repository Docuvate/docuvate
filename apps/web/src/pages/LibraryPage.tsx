// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ArrowDownUp, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';

import { LibraryFilterDrawer } from '../components/library/LibraryFilterDrawer';
import { LibraryFilterPanel } from '../components/library/LibraryFilterPanel';
import { LibrarySavedViewsMenu } from '../components/library/LibrarySavedViewsMenu';
import { LibraryViewSwitcher } from '../components/library/LibraryViewSwitcher';
import { SaveViewDialog } from '../components/library/SaveViewDialog';
import { AddExistingDocumentsDialog } from '../components/ordner/AddExistingDocumentsDialog';
import { DocumentFolderDnDProvider } from '../components/ordner/DocumentFolderDnD';
import { LibraryExportMenu, LibraryStageTabs, usePipelineOverview } from '../components/pipeline';
import { useToastNotify } from '../components/save/ToastProvider';
import { IconButton } from '../components/ui/IconButton';
import { Select } from '../components/ui/Select';
import { DocumentUploadProvider } from '../components/upload/DocumentUploadProvider';
import { UploadFileTrigger } from '../components/upload/UploadFileTrigger';
import { UploadDropzone } from '../components/UploadDropzone';
import { dateisystemSidebarWidthStyle } from '../lib/cssCustomProperties';
import { resolveLibraryDropTarget } from '../lib/documentUploadAssignment';
import { countLibraryActiveFilters } from '../lib/libraryActiveFilterCount';
import { librarySortSelectOptions, parseLibrarySortSelectValue } from '../lib/librarySortOptions';
import { useMediaQuery } from '../lib/useMediaQuery';
import { useNarrowTopbar } from '../lib/useNarrowTopbar';
import { LibraryPageDocumentSection } from './library/LibraryPageDocumentSection';
import { LibraryTreePane } from './library/LibraryTreePane';
import { useFolderTreeActions } from './library/useFolderTreeActions';
import { useLibraryDocumentContextMenu } from './library/useLibraryDocumentContextMenu';
import { useLibraryPageData } from './library/useLibraryPageData';
import { useTreePaneOpen } from './library/useTreePaneOpen';
import { useTreePaneWidth } from './library/useTreePaneWidth';

/** Sidebar + folder pane + table columns no longer fit side by side below this width. */
const COMPACT_LIBRARY_MEDIA_QUERY = '(max-width: 1280px)';

export function LibraryPage() {
  const mode = 'all' as const;
  const { folderId } = useParams<{ folderId?: string }>();
  const data = useLibraryPageData(mode);
  const [overviewKey, setOverviewKey] = useState(0);
  const dropTarget = useMemo(
    () =>
      resolveLibraryDropTarget({ mode, folderId, filters: data.filters, folders: data.folders }),
    [mode, folderId, data.filters, data.folders]
  );
  const onUploaded = () => {
    void data.load();
    void data.loadTaxonomy();
    setOverviewKey((key) => key + 1);
  };

  return (
    <DocumentUploadProvider dropTarget={dropTarget} onUploaded={onUploaded}>
      <DocumentFolderDnDProvider
        documents={data.items}
        selectedDocumentIds={data.selected}
        onMoved={() => {
          void data.load();
          void data.loadTaxonomy();
        }}
        onMoveError={() => undefined}
      >
        <LibraryWorkspace data={data} overviewKey={overviewKey} />
      </DocumentFolderDnDProvider>
    </DocumentUploadProvider>
  );
}

function LibraryWorkspace({
  data,
  overviewKey,
}: {
  data: ReturnType<typeof useLibraryPageData>;
  overviewKey: number;
}) {
  const { t } = useTranslation();
  const { pushSuccess, pushError } = useToastNotify();
  const ctx = useLibraryDocumentContextMenu(data);
  const filterToggleRef = useRef<HTMLButtonElement | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [saveViewOpen, setSaveViewOpen] = useState(false);
  const narrow = useNarrowTopbar();
  // Below this width the folder pane would squeeze the document titles away.
  const compact = useMediaQuery(COMPACT_LIBRARY_MEDIA_QUERY);
  const [storedTreeOpen, setStoredTreeOpen] = useTreePaneOpen();
  const [narrowTreeOpen, setNarrowTreeOpen] = useState(false);
  // Phones and small windows start with the documents; the folder pane opens on demand.
  const treeOpen = compact ? narrowTreeOpen : storedTreeOpen;
  const setTreeOpen = compact ? setNarrowTreeOpen : setStoredTreeOpen;
  const [addExistingTarget, setAddExistingTarget] = useState<{
    folderId: string;
    label: string;
  } | null>(null);
  const pane = useTreePaneWidth();
  const treeActions = useFolderTreeActions({
    folders: data.folders,
    refresh: async () => {
      await data.loadTaxonomy();
    },
    reloadDocuments: () => void data.load(),
  });
  const sortOptions = useMemo(() => librarySortSelectOptions(t), [t]);
  const sortValue = `${data.filters.sort ?? 'updatedAt'}:${data.filters.order ?? 'desc'}`;
  const activeFilterCount = useMemo(() => countLibraryActiveFilters(data.filters), [data.filters]);
  const overview = usePipelineOverview(overviewKey);

  // Only a narrowed list needs a lead line; the plain library speaks for itself.
  const subtitle = data.filters.withoutNonInboxLabel
    ? t('library.withoutLabelFilter')
    : data.activeLabelNames.length > 0
      ? t('library.labelFilter', { labels: data.activeLabelNames.join(' + ') })
      : null;

  const filterPanel = (
    <LibraryFilterPanel
      filters={data.filters}
      filterableFields={data.filterableFields}
      statusOptions={data.statusOptions}
      onToggleFilter={data.toggleFilter}
      onToggleLabelFilter={data.toggleLabelFilter}
      onFieldFilterChange={data.setFieldFilter}
      filterMode={data.filterMode}
      onFilterModeChange={data.setFilterMode}
      filterQueryText={data.filterQueryText}
      onFilterQueryTextChange={data.setFilterQueryText}
      onApplyFilterQuery={data.applyFilterQueryText}
      filterParseIssues={data.filterParseIssues}
    />
  );

  const commands = (
    <>
      <LibraryViewSwitcher value={data.viewMode} onChange={data.onViewModeChange} withIcons />
      <Select
        className="library-toolbar-sort ribbon-select"
        icon={ArrowDownUp}
        title={`${t('library.sortLabel')}: ${sortOptions.find((option) => option.value === sortValue)?.label ?? ''}`}
        value={sortValue}
        onChange={(value) => {
          const { sort, order } = parseLibrarySortSelectValue(value);
          data.toggleFilter({ sort, order });
        }}
        options={[...sortOptions]}
        aria-label={t('library.sortLabel')}
      />
      <LibrarySavedViewsMenu
        onSaveView={() => {
          setSaveViewOpen(true);
        }}
        onUpdateActiveView={
          data.activeViewId
            ? () => {
                void data
                  .updateActiveSavedView()
                  .then(() => {
                    pushSuccess(t('common.saved'));
                  })
                  .catch((err: unknown) => {
                    pushError(err instanceof Error ? err.message : t('errors.generic'));
                  });
              }
            : undefined
        }
      />
      <LibraryExportMenu
        busy={data.exportBusy}
        disabled={!data.hasDocuments}
        selectedCount={data.bulkSelectedCount}
        onExport={(format) => {
          void data.exportFieldValues(format);
        }}
      />
      {/* Desktop imports through the sidebar and drag and drop; phones have no sidebar button in view. */}
      {narrow ? <UploadFileTrigger variant="primary" size="sm" icon /> : null}
    </>
  );

  return (
    <div className="page library-page library-page--workspace" data-ux="page">
      <div
        className="dateisystem-shell library-shell"
        style={dateisystemSidebarWidthStyle(pane.width)}
      >
        {treeOpen ? (
          <>
            <LibraryTreePane
              folders={data.folders}
              selection={{}}
              actions={treeActions}
              onAddDocuments={setAddExistingTarget}
            />
            <button
              type="button"
              className="dateisystem-split-handle"
              aria-label={t('filesystem.resizeSidebar')}
              onMouseDown={pane.onResizeStart}
              onKeyDown={(event) => {
                if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                  event.preventDefault();
                  pane.adjust(event.key === 'ArrowLeft' ? -16 : 16);
                }
              }}
            />
          </>
        ) : null}
        <section
          className="dateisystem-content-pane library-content-pane"
          aria-label={t('filesystem.contentPaneAria')}
        >
          <header className="page-header library-page-header">
            <div className="library-page-heading">
              <h1 data-ux="page-title">{data.activeViewName ?? data.pageTitle}</h1>
              {data.activeViewName ? (
                <p className="muted">
                  {t('savedViews.activeViewLead', { name: data.activeViewName })}
                </p>
              ) : subtitle ? (
                <p className="muted">{subtitle}</p>
              ) : null}
            </div>
            <LibraryStageTabs
              filters={data.filters}
              overview={overview}
              onSelect={(patch) => {
                data.toggleFilter(patch);
              }}
            />
          </header>
          <UploadDropzone compact={data.hasDocuments} showBar={false} />
          <div className="library-main">
            <LibraryPageDocumentSection
              data={data}
              ctx={ctx}
              enableDocumentDrag
              toolbarStart={
                <IconButton
                  icon={treeOpen ? PanelLeftClose : PanelLeftOpen}
                  label={treeOpen ? t('library.folderPaneHide') : t('library.folderPaneShow')}
                  aria-pressed={treeOpen}
                  className="library-tree-toggle"
                  onClick={() => {
                    setTreeOpen(!treeOpen);
                  }}
                />
              }
              toolbarEnd={commands}
              filterToggle={{
                expanded: filtersOpen,
                activeCount: activeFilterCount,
                onToggle: () => {
                  setFiltersOpen((open) => !open);
                },
                buttonRef: filterToggleRef,
              }}
            />
          </div>
        </section>
      </div>

      <LibraryFilterDrawer
        open={filtersOpen}
        onClose={() => {
          setFiltersOpen(false);
        }}
        returnFocusRef={filterToggleRef}
      >
        {filterPanel}
      </LibraryFilterDrawer>

      <SaveViewDialog
        open={saveViewOpen}
        onClose={() => {
          setSaveViewOpen(false);
        }}
        data={data}
      />

      {addExistingTarget ? (
        <AddExistingDocumentsDialog
          open
          folderId={addExistingTarget.folderId}
          folderLabel={addExistingTarget.label}
          onClose={() => {
            setAddExistingTarget(null);
          }}
          onAssigned={() => {
            void data.load();
            void data.loadTaxonomy();
          }}
        />
      ) : null}
    </div>
  );
}
