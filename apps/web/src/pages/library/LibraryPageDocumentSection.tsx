// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Search } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { DuplicateStackReviewDialog } from '../../components/library/DuplicateStackReviewDialog';
import { LibraryBulkBar } from '../../components/library/LibraryBulkBar';
import { LibraryDocumentGrid } from '../../components/library/LibraryDocumentGrid';
import { LibraryDocumentTable } from '../../components/library/LibraryDocumentTable';
import { LibraryFocusView } from '../../components/library/LibraryFocusView';
import { LibraryGroupedLabelSuggestionCard } from '../../components/library/LibraryGroupedLabelSuggestionCard';
import { LibraryViewSwitcher } from '../../components/library/LibraryViewSwitcher';
import { FilesystemChildFoldersSection } from '../../components/ordner/FilesystemChildFoldersSection';
import { MoveDocumentsFolderDialog } from '../../components/ordner/MoveDocumentsFolderDialog';
import { useToastNotify } from '../../components/save/ToastProvider';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ContextMenu } from '../../components/ui/ContextMenu';
import { IconButton } from '../../components/ui/IconButton';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { moveDocuments } from '../../lib/api';
import { formatUserFacingError } from '../../lib/apiErrors';
import { documentListQueryKey } from '../../lib/documents/documentListQueryKey';
import {
  librarySortSelectOptions,
  parseLibrarySortSelectValue,
} from '../../lib/librarySortOptions';
import { useNarrowTopbar } from '../../lib/useNarrowTopbar';
import type { useLibraryDocumentContextMenu } from './useLibraryDocumentContextMenu';
import type { useLibraryPageData } from './useLibraryPageData';

type LibraryData = ReturnType<typeof useLibraryPageData>;
type LibraryContext = ReturnType<typeof useLibraryDocumentContextMenu>;

interface LibraryFilterToggleProps {
  expanded: boolean;
  activeCount: number;
  onToggle: () => void;
  buttonRef?: RefObject<HTMLButtonElement>;
}

interface LibraryPageDocumentSectionProps {
  data: LibraryData;
  ctx: LibraryContext;
  enableDocumentDrag?: boolean;
  emptyStateOverride?: ReactNode;
  filterToggle?: LibraryFilterToggleProps;
  /** Controls before the search field (e.g. folder pane toggle). */
  toolbarStart?: ReactNode;
  /** Page commands after the search field (view, sort, views, export, upload). */
  toolbarEnd?: ReactNode;
  /**
   * Ordner view: hide redundant folder column (`hideFolderColumn` only).
   * Shared table column layout/responsive rules live in the library table styles — do not add here.
   */
  filesystemLayout?: boolean;
}

export function LibraryPageDocumentSection({
  data,
  ctx,
  enableDocumentDrag,
  emptyStateOverride,
  filterToggle,
  toolbarStart,
  toolbarEnd,
  filesystemLayout = false,
}: LibraryPageDocumentSectionProps) {
  const { t } = useTranslation();
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);
  const [moveBusy, setMoveBusy] = useState(false);
  const { pushError } = useToastNotify();
  const sortOptions = useMemo(() => librarySortSelectOptions(t), [t]);
  const compactLibrarySearch = useNarrowTopbar();
  const searchPlaceholderKey = filesystemLayout
    ? compactLibrarySearch
      ? 'library.searchPlaceholderShort'
      : 'library.searchPlaceholderFilesystem'
    : compactLibrarySearch
      ? 'library.searchPlaceholderCompact'
      : 'library.searchPlaceholder';
  const filterToggleLabel = filterToggle
    ? filterToggle.expanded
      ? t('library.filterToggleCollapse')
      : filterToggle.activeCount > 0
        ? t('library.filterToggleActive', { count: filterToggle.activeCount })
        : compactLibrarySearch
          ? t('library.filterToggleShort')
          : t('library.filterToggle')
    : null;
  const iconSearchSubmit = (compactLibrarySearch && !filesystemLayout) || Boolean(toolbarEnd);
  // Bulk commands appear with a selection; no placeholder bar and hint while nothing is selected.
  const showBulkBar = data.visibleSelectedCount > 0;
  const showTableArea =
    data.loading || data.items.length > 0 || (data.viewMode !== 'klassisch' && !data.error);
  const listScrollStorageKey = useMemo(() => {
    const key = documentListQueryKey({
      ...data.filters,
      q: data.query || undefined,
    });
    return `library-doc-scroll:${JSON.stringify(key[2] ?? '')}`;
  }, [data.filters, data.query]);
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = data;
  const loadMore = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage) {
      return;
    }
    void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);
  const listPagingProps = {
    hasNextPage: data.hasNextPage,
    isFetchingNextPage: data.isFetchingNextPage,
    onLoadMore: loadMore,
    listScrollStorageKey,
    showDocumentOwnerLine: data.showDocumentOwnerLine,
  };

  return (
    <>
      <Card
        className={
          [
            data.viewMode === 'fokus' ? 'library-main-card-focus' : '',
            filesystemLayout
              ? 'library-main-card-filesystem library-doc-table-card'
              : 'library-doc-table-card',
          ]
            .filter(Boolean)
            .join(' ') || undefined
        }
      >
        <div
          className={`library-list-toolbar${filesystemLayout ? ' library-list-toolbar-filesystem' : ''}`}
        >
          {toolbarStart}
          <form
            onSubmit={(e) => void data.onSearch(e)}
            className={`search-row library-list-search${filterToggle ? ' library-search-row' : ''}${!filesystemLayout && compactLibrarySearch ? ' library-list-search--compact' : ''}`}
          >
            <Input
              placeholder={t(searchPlaceholderKey)}
              value={data.query}
              onChange={(e) => {
                data.setQuery(e.target.value);
              }}
              aria-label={t('library.searchDocsAria')}
              enterKeyHint="search"
            />
            <div className="library-list-search-actions">
              {filterToggle && filterToggleLabel ? (
                <Button
                  ref={filterToggle.buttonRef ?? undefined}
                  type="button"
                  variant="secondary"
                  className="library-filter-toggle"
                  aria-expanded={filterToggle.expanded}
                  onClick={filterToggle.onToggle}
                >
                  {filterToggleLabel}
                </Button>
              ) : null}
              {iconSearchSubmit ? (
                <IconButton
                  type="submit"
                  icon={Search}
                  label={t('shell.search')}
                  className="library-search-submit-icon"
                />
              ) : (
                <Button type="submit" variant="secondary">
                  {t('shell.search')}
                </Button>
              )}
            </div>
          </form>
          {filesystemLayout ? (
            <div className="library-list-toolbar-controls">
              <LibraryViewSwitcher
                value={data.viewMode}
                onChange={data.onViewModeChange}
                variant="segmented"
              />
              <Select
                className="library-toolbar-sort-select"
                value={`${data.filters.sort ?? 'updatedAt'}:${data.filters.order ?? 'desc'}`}
                onChange={(value) => {
                  const { sort, order } = parseLibrarySortSelectValue(value);
                  data.toggleFilter({ sort, order });
                }}
                options={[...sortOptions]}
                aria-label={t('library.sortLabel')}
              />
            </div>
          ) : null}
          {toolbarEnd ? (
            <div className="library-list-toolbar-controls library-cmdbar-controls">
              {toolbarEnd}
            </div>
          ) : null}
        </div>

        {data.groupedLabelSuggestions.map((group) => (
          <LibraryGroupedLabelSuggestionCard
            key={group.tag.id}
            group={group}
            busy={data.groupedLabelBusy}
            onAccept={data.acceptGroupedLabelSuggestion}
          />
        ))}

        {showBulkBar ? (
          <LibraryBulkBar
            selectedCount={data.bulkSelectedCount}
            totalCount={data.totalCount}
            selectionScope={data.selectionScope}
            onSelectAllMatching={() => {
              void data.selectAllMatchingDocuments();
            }}
            bulkBusy={data.bulkBusy}
            selectedIds={[...data.selected]}
            items={data.items}
            tags={data.tags}
            folders={data.folders}
            onRunBulk={(action) => void data.runBulk(action)}
            onRequestBulkDelete={ctx.requestBulkDelete}
            onClearSelection={data.clearSelection}
            onRequestBulkMove={
              filesystemLayout && data.visibleSelectedCount > 0
                ? () => {
                    setMoveDialogOpen(true);
                  }
                : undefined
            }
          />
        ) : null}

        {data.error ? (
          <p className="error" role="alert">
            {data.error}
          </p>
        ) : null}

        {!data.loading && !data.error && data.items.length === 0
          ? (emptyStateOverride ?? (
              <div className="empty-state">
                <h2>{t('library.emptyTitle')}</h2>
                <p className="muted">{t('library.emptyHint')}</p>
              </div>
            ))
          : null}

        {filesystemLayout && data.childFoldersForView.length > 0 ? (
          <FilesystemChildFoldersSection
            folders={data.childFoldersForView}
            documentCounts={data.folderDocumentCounts}
          />
        ) : null}

        {showTableArea ? (
          <div className="library-documents-panel" aria-busy={data.loading} aria-live="polite">
            {data.loading ? (
              <div className="library-table-loading" role="status">
                <span className="library-table-loading-spinner" aria-hidden />
                <span className="sr-only">{t('library.loadingDocs')}</span>
              </div>
            ) : null}

            {data.viewMode === 'klassisch' ? (
              <LibraryDocumentTable
                items={data.items}
                selected={data.selected}
                onToggleSelect={data.toggleSelect}
                onToggleSelectAll={data.toggleSelectAll}
                onSort={data.setSort}
                onRefresh={() => {
                  void data.load();
                }}
                onContextMenu={ctx.openDocumentContextMenu}
                onRowMenu={ctx.openDocumentContextMenuFromRowAction}
                onContextMenuKeyboard={ctx.openDocumentContextMenuFromKeyboard}
                contextMenuDocumentId={ctx.contextMenu?.documentId ?? null}
                onReviewStack={(primaryId, versionId) => {
                  ctx.setStackReview({ primaryId, versionId: versionId ?? null });
                }}
                enableDocumentDrag={enableDocumentDrag}
                hideFolderColumn={filesystemLayout}
                visibleColumns={data.visibleColumns}
                suppressFolderFallbackForId={filesystemLayout ? data.activeFolderId : undefined}
                {...listPagingProps}
              />
            ) : null}
            {data.viewMode === 'karten' ? (
              <LibraryDocumentGrid
                items={data.items}
                selected={data.selected}
                onToggleSelect={data.toggleSelect}
                onContextMenu={ctx.openDocumentContextMenu}
                onRefresh={() => {
                  void data.load();
                }}
                onRequeueDocument={(documentId) => {
                  void data.requeueDocument(documentId);
                }}
                requeueBusyIds={data.requeueBusyIds}
                onReviewStack={(primaryId, versionId) => {
                  ctx.setStackReview({ primaryId, versionId: versionId ?? null });
                }}
                enableDocumentDrag={enableDocumentDrag}
                {...listPagingProps}
              />
            ) : null}
            {data.viewMode === 'fokus' ? (
              <LibraryFocusView
                items={data.items}
                selected={data.selected}
                onToggleSelect={data.toggleSelect}
                onContextMenu={ctx.openDocumentContextMenu}
                onRequeueDocument={(documentId) => {
                  void data.requeueDocument(documentId);
                }}
                requeueBusyIds={data.requeueBusyIds}
              />
            ) : null}
          </div>
        ) : null}
      </Card>

      <ContextMenu
        open={ctx.contextMenu != null && ctx.contextMenuItems.length > 0}
        x={ctx.contextMenu?.x ?? 0}
        y={ctx.contextMenu?.y ?? 0}
        title={ctx.contextMenuTitle}
        items={ctx.contextMenuItems}
        anchorRef={ctx.contextMenuAnchorRef}
        onClose={ctx.closeContextMenu}
      />

      {ctx.stackReview ? (
        <DuplicateStackReviewDialog
          key={`${ctx.stackReview.primaryId}:${ctx.stackReview.versionId ?? ''}`}
          primaryDocumentId={ctx.stackReview.primaryId}
          initialVersionId={ctx.stackReview.versionId}
          onClose={() => {
            ctx.setStackReview(null);
          }}
          onChanged={() => {
            void data.load();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={ctx.bulkDeleteConfirmCount != null}
        title={t('library.bulkDeleteTitle')}
        description={t('library.bulkDeleteDescription', {
          count: ctx.bulkDeleteConfirmCount ?? 0,
        })}
        confirmLabel={t('common.deletePermanently')}
        cancelLabel={t('common.cancel')}
        tone="danger"
        busy={data.bulkBusy}
        onCancel={ctx.cancelBulkDeleteConfirm}
        onConfirm={() => void ctx.confirmBulkDelete()}
      />

      {filesystemLayout ? (
        <MoveDocumentsFolderDialog
          open={moveDialogOpen}
          documentCount={data.visibleSelectedCount}
          folders={data.folders}
          busy={moveBusy}
          onCancel={() => {
            setMoveDialogOpen(false);
          }}
          onConfirm={(folderId) => {
            void (async () => {
              if (data.selected.size === 0) return;
              setMoveBusy(true);
              try {
                await moveDocuments({
                  documentIds: [...data.selected],
                  folderId,
                });
                setMoveDialogOpen(false);
                data.clearSelection();
                await data.load();
              } catch (error) {
                pushError(formatUserFacingError(error, t('errors.actionFailed')));
              } finally {
                setMoveBusy(false);
              }
            })();
          }}
        />
      ) : null}
    </>
  );
}
