// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractionBlock, LayoutIrDocument, LayoutIrPageSummary } from '@docuvate/contracts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { fetchDocumentLayoutTypst } from '../../lib/api';
import { extractedTextDisplayPages, extractedTextPageNumbers } from '../../lib/extractedTextPages';
import {
  blockHasLayoutGeometry,
  blocksHaveLayoutGeometry,
  extractionBlocksFromLayoutIr,
  findBlockIndex,
  groupBlocksIntoLines,
  textFromExtractionBlocks,
} from '../../lib/extractionLayout';
import { typstExportDegradedMessage } from '../../lib/layoutExportTypst';
import { layoutIrDocumentFromPageSummaries } from '../../lib/layoutIrPages';
import { buildLayoutReadingBlocks } from '../../lib/layoutIrReadingContent';
import { layoutOverlayPercentStyles } from '../../lib/pdfViewerVirtual';
import { useNarrowTopbar } from '../../lib/useNarrowTopbar';
import { useToastNotify } from '../save';
import { Button } from '../ui/Button';
import { ContextMenu, type ContextMenuEntry } from '../ui/ContextMenu';
import { Input } from '../ui/Input';
import { ExtractedLayoutFallback } from './ExtractedLayoutFallback';
import {
  ExtractedLayoutHtmlFrame,
  LAYOUT_IR_ZOOM_STEPS,
  type LayoutIrZoomStep,
} from './ExtractedLayoutHtmlFrame';
import { ExtractedTextPageNav } from './ExtractedTextPageNav';

type ContentMode = 'text' | 'layout';

const LAYOUT_IR_PLACEHOLDER = layoutIrDocumentFromPageSummaries([
  { page: 1, widthPt: 595, heightPt: 842 },
]);

interface ExtractedTextPanelProps {
  documentId?: string;
  fullText: string;
  layoutIrAvailable?: boolean;
  layoutIrDocument?: LayoutIrDocument | null;
  layoutIrPages?: LayoutIrPageSummary[];
  blocks: ExtractionBlock[];
  activePage: number;
  activeBlockIndex: number | null;
  pageSynced: boolean;
  onActivePageChange: (page: number) => void;
  onHighlightBlocks: (blocks: ExtractionBlock[]) => void;
  onBlocksChange: (blocks: ExtractionBlock[]) => void;
  onActiveBlockIndexChange: (index: number | null) => void;
  editMode?: boolean;
  allowCopy?: boolean;
  requeueBusy?: boolean;
  onRequeueExtraction?: () => void;
  documentTitle?: string;
  /** Hide Text/Layout toggle (layout workspace uses overlay on PDF). */
  textOnly?: boolean;
}

export function ExtractedTextPanel({
  documentId,
  fullText,
  layoutIrAvailable = false,
  layoutIrDocument = null,
  layoutIrPages,
  blocks,
  activePage,
  activeBlockIndex,
  pageSynced,
  onActivePageChange,
  onHighlightBlocks,
  onBlocksChange,
  onActiveBlockIndexChange,
  editMode = false,
  allowCopy = true,
  requeueBusy = false,
  onRequeueExtraction,
  documentTitle,
  textOnly = false,
}: ExtractedTextPanelProps) {
  const { t } = useTranslation();
  const { pushError, pushSuccess } = useToastNotify();
  const [copyHint, setCopyHint] = useState<string | null>(null);
  const [editingBlockIndex, setEditingBlockIndex] = useState<number | null>(null);
  const [contentMode, setContentMode] = useState<ContentMode>('text');
  const [layoutZoom, setLayoutZoom] = useState<LayoutIrZoomStep>(100);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportMenuPos, setExportMenuPos] = useState({ x: 0, y: 0 });
  const exportTriggerRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const narrowViewport = useNarrowTopbar();

  const [searchQuery, setSearchQuery] = useState('');
  const hasLayoutIr = (layoutIrPages?.length ?? 0) > 0;
  const layoutIrPending = layoutIrAvailable && !hasLayoutIr;
  const showModeToggle =
    !textOnly && !editMode && (blocks.length > 0 || fullText.trim().length > 0);
  const showLayoutPane = showModeToggle && contentMode === 'layout';

  const workingBlocks = useMemo(() => {
    if (blocksHaveLayoutGeometry(blocks)) return blocks;
    if (layoutIrDocument) return extractionBlocksFromLayoutIr(layoutIrDocument);
    return blocks;
  }, [blocks, layoutIrDocument]);

  const readingBlocks = useMemo(
    () => (layoutIrDocument ? buildLayoutReadingBlocks(layoutIrDocument) : []),
    [layoutIrDocument]
  );
  // Prefer readable flowing text in Text mode; absolute canvas only while editing.
  const readingMode = textOnly && !editMode && readingBlocks.length > 0;
  const layoutCanvas = textOnly && !readingMode && blocksHaveLayoutGeometry(workingBlocks);

  // Prefer layout IR page list when canvas is IR-backed so empty pages stay navigable.
  const pageNumbers = readingMode
    ? extractedTextPageNumbers(layoutIrDocument?.pages ?? [], readingBlocks)
    : layoutIrDocument && !blocksHaveLayoutGeometry(blocks)
      ? extractedTextPageNumbers(layoutIrDocument.pages, workingBlocks)
      : extractedTextPageNumbers(workingBlocks);
  const displayPages = extractedTextDisplayPages(pageNumbers, activePage, pageSynced);

  useEffect(() => {
    if (activeBlockIndex == null || editingBlockIndex != null) return;
    const host = bodyRef.current;
    if (!host) return;
    const activeBlock = workingBlocks.at(activeBlockIndex);
    if (activeBlock === undefined) {
      return;
    }
    const blockId = activeBlock.blockIndex ?? activeBlockIndex;
    let el =
      host.querySelector<HTMLElement>(`[data-block-id="${String(blockId)}"]`) ??
      host.querySelector<HTMLElement>(`[data-block-index="${String(activeBlockIndex)}"]`);
    if (!el && contentMode === 'layout') {
      const iframe = host.querySelector<HTMLIFrameElement>('.layout-ir-html-frame');
      el =
        iframe?.contentDocument?.querySelector<HTMLElement>(
          `[data-block-id="${String(blockId)}"]`
        ) ??
        iframe?.contentDocument?.querySelector<HTMLElement>(
          `[data-block-index="${String(activeBlockIndex)}"]`
        ) ??
        null;
    }
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [activeBlockIndex, workingBlocks, editingBlockIndex, contentMode]);

  useEffect(() => {
    if (!pageSynced) return;
    const host = bodyRef.current;
    if (host) host.scrollTop = 0;
  }, [activePage, pageSynced]);

  useEffect(() => {
    if (editingBlockIndex === null) {
      return;
    }
    bodyRef.current?.querySelector<HTMLInputElement>('.extracted-text-inline-edit')?.focus();
  }, [editingBlockIndex]);

  useEffect(() => {
    if (narrowViewport && hasLayoutIr) {
      setContentMode('text');
    }
  }, [hasLayoutIr, narrowViewport]);

  const copyText = useCallback(
    async (text: string, hint: string) => {
      try {
        await navigator.clipboard.writeText(text);
        setCopyHint(hint);
        window.setTimeout(() => {
          setCopyHint(null);
        }, 2000);
      } catch {
        setCopyHint(t('documents.extractedTextCopyFailed'));
      }
    },
    [t]
  );

  const onCopyPlain = useCallback(() => {
    const sel = window.getSelection()?.toString().trim();
    if (sel) {
      void copyText(sel, t('documents.extractedTextSelectionCopied'));
      return;
    }
    const plain = fullText.trim() || textFromExtractionBlocks(workingBlocks);
    void copyText(plain, t('documents.extractedTextCopied'));
    setExportMenuOpen(false);
  }, [workingBlocks, copyText, fullText, t]);

  const downloadTypst = useCallback(
    async (mode: 'exakt' | 'semantisch') => {
      if (!documentId) return;
      try {
        const { typst, reconstructionReliable, unreliableReason } = await fetchDocumentLayoutTypst(
          documentId,
          mode
        );
        const blob = new Blob([typst], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const safeTitle = (documentTitle ?? 'document')
          .replace(/[^\wäöüÄÖÜß.-]+/g, '-')
          .slice(0, 80);
        const suffix = mode === 'semantisch' ? '-semantisch' : '-exakt';
        a.download = `${safeTitle}-layout${suffix}.typ`;
        a.click();
        window.setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 0);
        setExportMenuOpen(false);
        if (!reconstructionReliable) {
          pushSuccess(typstExportDegradedMessage(t, unreliableReason));
        }
      } catch {
        pushError(t('documents.layoutExportTypstFailed'));
      }
    },
    [documentId, documentTitle, pushError, pushSuccess, t]
  );

  const exportMenuItems = useMemo((): ContextMenuEntry[] => {
    const items: ContextMenuEntry[] = [];
    if (hasLayoutIr) {
      items.push({
        kind: 'item',
        id: 'export-typst-semantisch',
        label: t('documents.layoutExportTypstSemantisch'),
        onSelect: () => {
          void downloadTypst('semantisch');
        },
      });
      items.push({
        kind: 'item',
        id: 'export-typst-exakt',
        label: t('documents.layoutExportTypstExakt'),
        onSelect: () => {
          void downloadTypst('exakt');
        },
      });
    }
    const copyableText = fullText.trim() || textFromExtractionBlocks(workingBlocks).trim();
    const canCopy = allowCopy && copyableText.length > 0;
    if (canCopy) {
      items.push({
        kind: 'item',
        id: 'copy-plain',
        label: t('documents.extractedTextCopyPlain'),
        onSelect: onCopyPlain,
      });
    }
    return items;
  }, [allowCopy, workingBlocks, downloadTypst, fullText, hasLayoutIr, onCopyPlain, t]);

  function selectBlock(block: ExtractionBlock) {
    const index = findBlockIndex(workingBlocks, block);
    if (index < 0) return;
    setEditingBlockIndex(null);
    onActiveBlockIndexChange(index);
    onActivePageChange(block.page);
    onHighlightBlocks([block]);
  }

  const copyableText = fullText.trim() || textFromExtractionBlocks(workingBlocks).trim();
  const canCopy = copyableText.length > 0;
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const lineMatchesSearch = (line: string): boolean =>
    normalizedSearch.length > 0 && line.toLowerCase().includes(normalizedSearch);

  const layoutPageCount = layoutIrPages?.length ?? pageNumbers.length;
  const crosslinkHint =
    pageSynced && layoutPageCount > 1
      ? t('documents.extractedTextPageLink', {
          page: activePage,
          total: layoutPageCount,
        })
      : t('documents.extractedTextLink');
  const pageHint = editMode
    ? `${crosslinkHint}${t('documents.extractedTextEditHint')}`
    : crosslinkHint;
  const hasDisplayContent =
    workingBlocks.length > 0 || fullText.trim().length > 0 || readingBlocks.length > 0;
  const showToolbar = allowCopy || hasDisplayContent;

  const showCopy = allowCopy && canCopy;

  const showPageNav = textOnly && pageSynced && pageNumbers.length > 1;

  function renderEditableBlock(block: ExtractionBlock, index: number, layout = false) {
    const isActive = activeBlockIndex === index;
    const isEditing = editingBlockIndex === index;
    const searchHit = lineMatchesSearch(block.text);
    if (editMode && isEditing) {
      return (
        <Input
          className={`extracted-text-inline-edit${layout ? ' extracted-text-inline-edit--layout' : ''}`}
          value={block.text}
          aria-label={t('documents.extractedTextEditBlockAria')}
          onChange={(e) => {
            if (index < 0) return;
            const next = workingBlocks.map((row, i) =>
              i === index ? { ...row, text: e.target.value } : row
            );
            onBlocksChange(next);
          }}
          onBlur={() => {
            setEditingBlockIndex(null);
            onActiveBlockIndexChange(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'Escape') {
              e.preventDefault();
              setEditingBlockIndex(null);
              onActiveBlockIndexChange(null);
            }
          }}
        />
      );
    }
    return (
      <span
        role="button"
        tabIndex={0}
        data-block-index={index}
        data-block-id={block.blockIndex ?? index}
        className={`extracted-text-segment${isActive ? ' extracted-text-segment-active' : ''}${
          searchHit ? ' extracted-text-line-search-hit' : ''
        }${layout ? ' extracted-text-segment--layout' : ''}`}
        onClick={() => {
          selectBlock(block);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectBlock(block);
          }
        }}
        onDoubleClick={(e) => {
          if (!editMode) return;
          e.preventDefault();
          if (index < 0) return;
          setEditingBlockIndex(index);
          onActiveBlockIndexChange(index);
        }}
      >
        {block.text}
      </span>
    );
  }

  const pageAspect = (page: number): number => {
    const summary =
      layoutIrPages?.find((p) => p.page === page) ??
      layoutIrDocument?.pages.find((p) => p.page === page);
    const w = summary && 'widthPt' in summary ? summary.widthPt : 595;
    const h = summary && 'heightPt' in summary ? summary.heightPt : 842;
    return w > 0 && h > 0 ? w / h : 595 / 842;
  };

  const textPane = readingMode ? (
    displayPages.map((page) => {
      const pageBlocks = readingBlocks.filter((block) => block.page === page);
      return (
        <section
          key={page}
          className="extracted-text-page extracted-text-reading-page"
          data-page={page}
          aria-label={t('documents.extractedTextPageAria', { page })}
        >
          {pageBlocks.length === 0 ? (
            <p className="muted extracted-text-page-empty">
              {t('documents.extractedTextPageEmpty', { page })}
            </p>
          ) : null}
          {pageBlocks.map((block) => {
            const hitClass = lineMatchesSearch(block.text) ? ' extracted-text-line-search-hit' : '';
            return block.kind === 'heading' ? (
              <h3
                key={block.id}
                className={`extracted-text-reading-heading extracted-text-reading-heading-${String(block.level ?? 2)}${hitClass}`}
              >
                {block.text}
              </h3>
            ) : (
              <p key={block.id} className={`extracted-text-reading-paragraph${hitClass}`}>
                {block.text}
              </p>
            );
          })}
        </section>
      );
    })
  ) : layoutCanvas ? (
    displayPages.map((page) => {
      const pageBlocks = workingBlocks.filter(
        (block) => block.page === page && blockHasLayoutGeometry(block)
      );
      return (
        <section
          key={page}
          className="extracted-text-page extracted-text-layout-page"
          data-page={page}
          aria-label={t('documents.extractedTextPageAria', { page })}
        >
          {pageBlocks.length === 0 ? (
            <p className="muted extracted-text-page-empty">
              {t('documents.extractedTextPageEmpty', { page })}
            </p>
          ) : (
            <div
              className="extracted-text-page-canvas"
              data-testid="extracted-text-page-canvas"
              style={{ aspectRatio: String(pageAspect(page)) }}
            >
              {pageBlocks.map((block) => {
                const index = findBlockIndex(workingBlocks, block);
                const box = layoutOverlayPercentStyles(block);
                return (
                  <div
                    key={`${String(block.page)}-${String(block.blockIndex ?? index)}-${String(block.x)}-${String(block.y)}`}
                    className={`extracted-text-layout-block${
                      activeBlockIndex === index ? ' extracted-text-layout-block--active' : ''
                    }${editingBlockIndex === index ? ' extracted-text-layout-block--editing' : ''}`}
                    style={box}
                  >
                    {renderEditableBlock(block, index, true)}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      );
    })
  ) : workingBlocks.length > 0 ? (
    displayPages.map((page) => (
      <section
        key={page}
        className="extracted-text-page"
        data-page={page}
        aria-label={t('documents.extractedTextPageAria', { page })}
      >
        {pageNumbers.length > 1 || textOnly ? (
          <h3 className="extracted-text-page-title">
            {t('documents.extractedTextPageTitle', { page })}
          </h3>
        ) : null}
        {groupBlocksIntoLines(workingBlocks, page).map((line) => {
          const lineKey = line.map((b) => `${String(b.x)}-${String(b.y)}-${b.text}`).join('|');
          const lineText = line.map((b) => b.text).join(' ');
          return (
            <p
              key={lineKey}
              className={`extracted-text-line${lineMatchesSearch(lineText) ? ' extracted-text-line-search-hit' : ''}`}
            >
              {line.map((block, wordIdx) => {
                const index = findBlockIndex(workingBlocks, block);
                return (
                  <span
                    key={`${String(block.page)}-${String(block.blockIndex ?? index)}-${String(block.x)}-${block.text}`}
                    className="extracted-text-word-wrap"
                  >
                    {wordIdx > 0 ? ' ' : null}
                    {renderEditableBlock(block, index)}
                  </span>
                );
              })}
            </p>
          );
        })}
      </section>
    ))
  ) : fullText ? (
    <pre className="extraction-text extraction-text-flowing extraction-text-mono">{fullText}</pre>
  ) : (
    <p className="muted extraction-empty">{t('documents.extractionEmptyText')}</p>
  );

  const frameLayoutIr =
    layoutIrPages && layoutIrPages.length > 0
      ? layoutIrDocumentFromPageSummaries(layoutIrPages)
      : LAYOUT_IR_PLACEHOLDER;
  const canShowLayoutFrame = Boolean(documentId) && (layoutIrPending || hasLayoutIr);
  const layoutPane =
    canShowLayoutFrame && documentId ? (
      <ExtractedLayoutHtmlFrame
        documentId={documentId}
        layoutIr={frameLayoutIr}
        activePage={activePage}
        pageSynced={pageSynced}
        pageCount={frameLayoutIr.pages.length}
        zoom={layoutZoom}
        requeueBusy={requeueBusy}
        onRequeueExtraction={onRequeueExtraction}
        suspendHtmlFetch={layoutIrPending}
      />
    ) : (
      <ExtractedLayoutFallback requeueBusy={requeueBusy} onRequeue={onRequeueExtraction} />
    );

  const openExportMenu = useCallback(() => {
    const trigger = exportTriggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    setExportMenuPos({ x: rect.right, y: rect.bottom + 4 });
    setExportMenuOpen(true);
  }, []);

  return (
    <div className={`extracted-text-panel${textOnly ? ' extracted-text-panel-d7' : ''}`}>
      {textOnly ? (
        <div className="extracted-text-d7-head">
          <span className="extracted-text-d7-title">
            {t('documents.extractedTextRecognizedTitle')}
          </span>
          <Input
            className="extracted-text-d7-search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
            }}
            placeholder={t('documents.extractedTextSearchPlaceholder')}
            aria-label={t('documents.extractedTextSearchPlaceholder')}
          />
          {canCopy ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                onCopyPlain();
              }}
            >
              {t('documents.extractedTextCopyButton')}
            </Button>
          ) : null}
        </div>
      ) : null}
      {showToolbar ? (
        <div className="extracted-text-toolbar">
          <div className="extracted-text-toolbar-primary">
            {showModeToggle ? (
              <div
                className="extracted-text-view-toggle"
                role="group"
                aria-label={t('documents.extractedContentViewAria')}
              >
                <Button
                  type="button"
                  variant={contentMode === 'text' ? 'secondary' : 'ghost'}
                  aria-pressed={contentMode === 'text'}
                  onClick={() => {
                    setContentMode('text');
                  }}
                >
                  {t('documents.extractedContentModeText')}
                </Button>
                <Button
                  type="button"
                  variant={contentMode === 'layout' ? 'secondary' : 'ghost'}
                  aria-pressed={contentMode === 'layout'}
                  onClick={() => {
                    setContentMode('layout');
                  }}
                >
                  {t('documents.extractedContentModeLayout')}
                </Button>
              </div>
            ) : null}
            {hasDisplayContent ? (
              <span className="muted extracted-text-toolbar-label">{pageHint}</span>
            ) : null}
          </div>
          <div className="extracted-text-toolbar-actions">
            {copyHint ? <span className="muted extracted-text-copy-hint">{copyHint}</span> : null}
            {(hasLayoutIr || showCopy) && exportMenuItems.length > 0 ? (
              <div className="extracted-text-export-menu">
                <Button
                  ref={exportTriggerRef}
                  type="button"
                  variant="ghost"
                  aria-expanded={exportMenuOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    if (exportMenuOpen) setExportMenuOpen(false);
                    else openExportMenu();
                  }}
                >
                  {t('documents.layoutExportMenu')}
                </Button>
                <ContextMenu
                  open={exportMenuOpen}
                  x={exportMenuPos.x}
                  y={exportMenuPos.y}
                  items={exportMenuItems}
                  anchorRef={exportTriggerRef}
                  onClose={() => {
                    setExportMenuOpen(false);
                    exportTriggerRef.current?.focus();
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {showLayoutPane ? (
        <div
          className="layout-ir-zoom-toolbar"
          role="toolbar"
          aria-label={t('documents.layoutZoomAria')}
        >
          {LAYOUT_IR_ZOOM_STEPS.map((step) => (
            <Button
              key={step}
              type="button"
              variant={layoutZoom === step ? 'secondary' : 'ghost'}
              className="layout-ir-zoom-btn"
              aria-pressed={layoutZoom === step}
              onClick={() => {
                setLayoutZoom(step);
              }}
            >
              {t('documents.layoutZoomPercent', { value: step })}
            </Button>
          ))}
        </div>
      ) : null}

      {showPageNav && !showLayoutPane ? (
        <ExtractedTextPageNav
          pageNumbers={pageNumbers}
          activePage={activePage}
          onPageChange={onActivePageChange}
        />
      ) : null}

      <div className="extracted-text-body" ref={bodyRef}>
        {showLayoutPane ? layoutPane : textPane}
      </div>
    </div>
  );
}
