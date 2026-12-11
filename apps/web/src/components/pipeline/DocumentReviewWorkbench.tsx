// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentDto, ExtractedField, FieldSuggestionRow } from '@docuvate/contracts';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  CircleSlash,
  Crosshair,
  ListChecks,
  Pencil,
  Undo2,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';

import { confidenceLevelFromRatio } from '../../lib/confidenceLevel';
import { summarizeDocumentOpenWork } from '../../lib/documentOpenWork';
import {
  safeConfirmKeys,
  type SuggestionRejectRef,
  type WorkbenchRow,
  workbenchRows,
} from '../../lib/reviewWorkbench';
import { ribbonActionClass } from '../../lib/ribbonAction';
import { routes } from '../../lib/routes';
import { AppRibbon, RibbonGroup } from '../layout/AppRibbon';
import { RibbonButton, RibbonDropdown } from '../layout/RibbonControls';

interface FieldTarget {
  key: string;
  label: string;
}

interface DocumentReviewWorkbenchProps {
  doc: DocumentDto;
  fields: readonly ExtractedField[];
  suggestions: readonly FieldSuggestionRow[];
  fieldLabelForKey: (key: string) => string;
  /** Fields a value can be moved to ("value right, field wrong"). */
  fieldTargets: readonly FieldTarget[];
  saving: boolean;
  nextDocumentId: string | null;
  /** The Felder tab is the active ribbon tab: render its band and listen to its keys. */
  active: boolean;
  onConfirm: (key: string) => void;
  onConfirmMany: (keys: string[]) => void;
  onSaveValue: (key: string, value: string) => void;
  onAcceptSuggestion: (key: string, value: string) => void;
  /** Durable reject of this field+value for the document (status Verworfen). */
  onRejectSuggestion: (key: string, value: string) => void;
  rejects?: readonly SuggestionRejectRef[];
  onUndoReject?: (correctionId: string) => void;
  onReassign: (fromKey: string, toKey: string) => void;
  /** Show where a value sits in the document (highlight + page jump). */
  onLocate: (value: string) => void;
  /** Start bounding-box correction for the active field. */
  onCorrectPosition?: (fieldKey: string) => void;
  /** Focus the first open value when the document opens (arriving from "next document"). */
  autoFocusFirst?: boolean;
  /** External entry points (Details / Layout) open value edit here — one primary path. */
  requestEditFieldKey?: string | null;
  onRequestEditFieldHandled?: () => void;
}

type Mode =
  | { kind: 'edit' }
  | { kind: 'overwrite'; toKey: string; current: string }
  | null;

/** Link to a document that opens straight into keyboard review. */
function reviewDocumentHref(documentId: string): string {
  return `${routes.documents}/${documentId}?review=1`;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  );
}

/**
 * Felder band of the document ribbon: one value at a time, worst first. Accept, correct in place,
 * move it to the right field or reject it, all from the band or with single keys. The full list
 * is a gallery that drops from the band; nothing sits beside or below the document.
 */
export function DocumentReviewWorkbench({
  doc,
  fields,
  suggestions,
  fieldLabelForKey,
  fieldTargets,
  saving,
  nextDocumentId,
  active,
  onConfirm,
  onConfirmMany,
  onSaveValue,
  onAcceptSuggestion,
  onRejectSuggestion,
  rejects = [],
  onUndoReject,
  onReassign,
  onLocate,
  onCorrectPosition,
  autoFocusFirst = false,
  requestEditFieldKey = null,
  onRequestEditFieldHandled,
}: DocumentReviewWorkbenchProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const rows = useMemo(
    () => workbenchRows(fields, suggestions, rejects),
    [fields, suggestions, rejects]
  );
  const openWork = useMemo(
    () => summarizeDocumentOpenWork(doc, fields, suggestions, rejects),
    [doc, fields, suggestions, rejects]
  );
  const safeKeys = safeConfirmKeys(rows);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>(null);
  const [draft, setDraft] = useState('');
  const editRef = useRef<HTMLInputElement>(null);

  // The active value follows its key; when it is gone (accepted, moved), take the first open one.
  const firstOpenIndex = rows.findIndex((row) => row.state !== 'confirmed');
  const keyedIndex = activeKey === null ? -1 : rows.findIndex((row) => row.key === activeKey);
  const index = keyedIndex >= 0 ? keyedIndex : Math.max(0, firstOpenIndex);
  const row = rows.at(index);
  const label = row ? fieldLabelForKey(row.key) : '';

  const select = useCallback(
    (next: number) => {
      const target = rows.at(Math.max(0, Math.min(rows.length - 1, next)));
      if (!target) return;
      setMode(null);
      setActiveKey(target.key);
      onLocate(target.value);
    },
    [rows, onLocate]
  );

  /** After a decision, continue with the next open value (Goal gradient: the loop never stalls). */
  const advanceFrom = useCallback(
    (key: string) => {
      const from = rows.findIndex((candidate) => candidate.key === key);
      const next =
        rows.find((candidate, i) => i > from && candidate.state !== 'confirmed') ??
        rows.find((candidate) => candidate.key !== key && candidate.state !== 'confirmed');
      setMode(null);
      setActiveKey(next?.key ?? null);
      if (next) onLocate(next.value);
    },
    [rows, onLocate]
  );

  useEffect(() => {
    if (!autoFocusFirst) return;
    setActiveKey(null);
    setMode(null);
  }, [autoFocusFirst, doc.id]);

  useEffect(() => {
    if (mode?.kind === 'edit') editRef.current?.focus();
  }, [mode]);

  const startEdit = useCallback((target: WorkbenchRow) => {
    setActiveKey(target.key);
    setDraft(target.value);
    setMode({ kind: 'edit' });
  }, []);

  useEffect(() => {
    if (!requestEditFieldKey) return;
    const target = rows.find((candidate) => candidate.key === requestEditFieldKey);
    if (target) startEdit(target);
    onRequestEditFieldHandled?.();
  }, [onRequestEditFieldHandled, requestEditFieldKey, rows, startEdit]);

  const accept = useCallback(
    (target: WorkbenchRow) => {
      if (target.state === 'confirmed') {
        advanceFrom(target.key);
        return;
      }
      if (target.state === 'suggested') onAcceptSuggestion(target.key, target.value);
      else onConfirm(target.key);
      advanceFrom(target.key);
    },
    [advanceFrom, onAcceptSuggestion, onConfirm]
  );

  const reject = useCallback(
    (target: WorkbenchRow) => {
      if (target.state === 'confirmed') return;
      onRejectSuggestion(target.key, target.value);
      advanceFrom(target.key);
    },
    [advanceFrom, onRejectSuggestion]
  );

  const moveTo = useCallback(
    (target: WorkbenchRow, toKey: string, force = false) => {
      const existing = fields.find((field) => field.key === toKey);
      // Never silently replace a value a person already confirmed.
      if (
        !force &&
        existing?.userConfirmed === true &&
        existing.value.trim() !== target.value.trim()
      ) {
        setMode({ kind: 'overwrite', toKey, current: existing.value });
        return;
      }
      if (target.state === 'suggested') onAcceptSuggestion(toKey, target.value);
      else onReassign(target.key, toKey);
      advanceFrom(target.key);
    },
    [advanceFrom, fields, onAcceptSuggestion, onReassign]
  );

  function submitEdit(event: FormEvent) {
    event.preventDefault();
    if (!row) return;
    const value = draft.trim();
    if (value && value !== row.value) {
      if (row.state === 'suggested') onAcceptSuggestion(row.key, value);
      else onSaveValue(row.key, value);
      advanceFrom(row.key);
      return;
    }
    setMode(null);
  }

  // Single-key commands of the Felder tab (Jakob's law: J/K, Enter, E, X, N as in review tools).
  useEffect(() => {
    if (!active) return;
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      if (isTypingTarget(event.target)) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const onButton =
        event.target instanceof HTMLElement && event.target.closest('button, a') !== null;
      if (!row && key !== 'n') return;
      switch (key) {
        case 'j':
          select(index + 1);
          break;
        case 'k':
          select(index - 1);
          break;
        case 'Enter':
          // Enter on a focused button runs that button; only the plain page means "accept".
          if (onButton || !row) return;
          accept(row);
          break;
        case 'a':
          if (row) accept(row);
          break;
        case 'e':
        case 'F2':
          if (row) startEdit(row);
          break;
        case 'x':
          if (row) reject(row);
          break;
        case 'n':
          if (!nextDocumentId) return;
          navigate(reviewDocumentHref(nextDocumentId));
          break;
        default:
          return;
      }
      event.preventDefault();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [active, row, index, select, accept, reject, startEdit, navigate, nextDocumentId]);

  if (!active) return null;

  const level = row?.confidence == null ? null : confidenceLevelFromRatio(row.confidence);
  const stateText = (target: WorkbenchRow) =>
    target.state === 'confirmed'
      ? t('pipeline.workbench.state.confirmed')
      : target.state === 'suggested'
        ? t('pipeline.workbench.state.suggested')
        : target.confidence == null
          ? t('pipeline.workbench.state.review')
          : t('pipeline.workbench.confidence', { percent: Math.round(target.confidence * 100) });
  const targets = row ? fieldTargets.filter((target) => target.key !== row.key) : [];
  const openCount = openWork.openFields;

  return (
    <AppRibbon>
      <RibbonGroup label={t('docRibbon.fields.value')} order={1}>
        <div
          className="ribbon-field"
          data-testid="ribbon-field"
          data-field-key={row?.key ?? ''}
          data-row-state={row?.state ?? ''}
          data-open-count={openWork.openTotal}
          data-workbench-done={openWork.isDone ? 'true' : 'false'}
        >
          {rows.length === 0 ? (
            <span className="ribbon-field-empty">{t('docRibbon.fields.none')}</span>
          ) : (
            <>
              <button
                type="button"
                className={ribbonActionClass('tertiary', { className: 'ribbon-icon-only' })}
                aria-label={t('docRibbon.fields.previous')}
                title={`${t('docRibbon.fields.previous')} (K)`}
                aria-keyshortcuts="K"
                disabled={index <= 0}
                onClick={() => {
                  select(index - 1);
                }}
              >
                <ChevronLeft size={16} strokeWidth={2} aria-hidden />
              </button>
              <span className="ribbon-field-position" aria-live="polite">
                {t('docRibbon.fields.position', { current: index + 1, total: rows.length })}
              </span>
              <button
                type="button"
                className={ribbonActionClass('tertiary', { className: 'ribbon-icon-only' })}
                aria-label={t('docRibbon.fields.next')}
                title={`${t('docRibbon.fields.next')} (J)`}
                aria-keyshortcuts="J"
                disabled={index >= rows.length - 1}
                onClick={() => {
                  select(index + 1);
                }}
              >
                <ChevronRight size={16} strokeWidth={2} aria-hidden />
              </button>
              {row ? (
                mode?.kind === 'edit' ? (
                  <form className="ribbon-field-edit" onSubmit={submitEdit}>
                    <label className="ribbon-field-label" htmlFor="ribbon-field-input">
                      {label}
                    </label>
                    <input
                      id="ribbon-field-input"
                      ref={editRef}
                      className="input ribbon-input"
                      value={draft}
                      aria-label={t('pipeline.workbench.editAria', { field: label })}
                      onChange={(event) => {
                        setDraft(event.target.value);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                          event.preventDefault();
                          setMode(null);
                        }
                      }}
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    className="ribbon-field-value"
                    title={t('docRibbon.fields.locate')}
                    onClick={() => {
                      onLocate(row.value);
                    }}
                    onDoubleClick={() => {
                      startEdit(row);
                    }}
                  >
                    <span className="ribbon-field-label">{label}</span>
                    <span className="ribbon-field-text">{row.value}</span>
                  </button>
                )
              ) : null}
              {row ? (
                <span
                  className={`ribbon-field-state ribbon-field-state--${row.state}${level ? ` ribbon-field-state--${level}` : ''}`}
                >
                  {stateText(row)}
                </span>
              ) : null}
            </>
          )}
        </div>
      </RibbonGroup>

      {row ? (
        <RibbonGroup label={t('docRibbon.fields.decide')} order={2}>
          {mode?.kind === 'overwrite' ? (
            <div className="ribbon-inline-confirm" role="alert">
              <span>
                {t('pipeline.workbench.overwrite', {
                  field: fieldLabelForKey(mode.toKey),
                  value: mode.current,
                })}
              </span>
              <RibbonButton
                icon={ArrowLeftRight}
                tier="primary"
                label={t('pipeline.workbench.overwriteConfirm')}
                onClick={() => {
                  moveTo(row, mode.toKey, true);
                }}
              />
              <RibbonButton
                icon={Undo2}
                label={t('common.cancel')}
                onClick={() => {
                  setMode(null);
                }}
              />
            </div>
          ) : mode?.kind === 'edit' ? (
            <>
              <RibbonButton
                icon={Check}
                tier="primary"
                label={t('pipeline.workbench.save')}
                shortcut="Enter"
                disabled={saving}
                onClick={() => {
                  editRef.current?.form?.requestSubmit();
                }}
              />
              {onCorrectPosition ? (
                <RibbonButton
                  icon={Crosshair}
                  label={t('documents.fieldPositionCorrect')}
                  testId="field-position-correct"
                  onClick={() => {
                    onCorrectPosition(row.key);
                  }}
                />
              ) : null}
              <RibbonButton
                icon={Undo2}
                label={t('common.cancel')}
                shortcut="Esc"
                onClick={() => {
                  setMode(null);
                }}
              />
            </>
          ) : (
            <>
              <RibbonButton
                icon={Check}
                tier={row.state === 'confirmed' ? 'secondary' : 'primary'}
                label={
                  row.state === 'confirmed'
                    ? t('docRibbon.fields.continue')
                    : t('docRibbon.fields.accept')
                }
                shortcut="Enter"
                disabled={saving}
                testId="ribbon-field-accept"
                onClick={() => {
                  accept(row);
                }}
              />
              <RibbonButton
                icon={Pencil}
                label={t('docRibbon.fields.correct')}
                shortcut="E"
                testId="ribbon-field-correct"
                onClick={() => {
                  startEdit(row);
                }}
              />
              {targets.length > 0 ? (
                <RibbonDropdown
                  icon={ArrowLeftRight}
                  label={t('docRibbon.fields.otherField')}
                  testId="ribbon-field-reassign"
                >
                  {(close) => (
                    <ul className="ribbon-menu-list" role="menu">
                      {targets.map((target) => (
                        <li key={target.key}>
                          <button
                            type="button"
                            role="menuitem"
                            className="ribbon-menu-item"
                            onClick={() => {
                              close();
                              moveTo(row, target.key);
                            }}
                          >
                            {target.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </RibbonDropdown>
              ) : null}
              {row.state !== 'confirmed' ? (
                <RibbonButton
                  icon={CircleSlash}
                  label={t('docRibbon.fields.reject')}
                  title={`${t('pipeline.workbench.rejectTooltip')} (X)`}
                  shortcut="X"
                  disabled={saving}
                  testId="review-workbench-reject"
                  onClick={() => {
                    reject(row);
                  }}
                />
              ) : null}
            </>
          )}
        </RibbonGroup>
      ) : null}

      <RibbonGroup label={t('docRibbon.fields.continueGroup')} order={3}>
        <RibbonDropdown
          icon={ListChecks}
          label={t('docRibbon.fields.list')}
          badge={openCount > 0 ? t('pipeline.workbench.open', { count: openCount }) : undefined}
          size="wide"
          foldEarly
          testId="ribbon-field-list"
        >
          {(close) => (
            <div className="ribbon-gallery">
              {rows.length === 0 ? (
                <p className="ribbon-gallery-empty">{t('pipeline.workbench.empty')}</p>
              ) : (
                <ol className="ribbon-gallery-list" aria-label={t('pipeline.workbench.listAria')}>
                  {rows.map((item, i) => (
                    <li
                      key={item.key}
                      className={`ribbon-gallery-row ribbon-gallery-row--${item.state}${i === index ? ' active' : ''}`}
                      data-field-key={item.key}
                      data-row-state={item.state}
                    >
                      <button
                        type="button"
                        className="ribbon-gallery-main"
                        onClick={() => {
                          close();
                          select(i);
                        }}
                      >
                        <span className="ribbon-field-label">{fieldLabelForKey(item.key)}</span>
                        <span className="ribbon-field-text">{item.value}</span>
                        <span className={`ribbon-field-state ribbon-field-state--${item.state}`}>
                          {stateText(item)}
                        </span>
                      </button>
                      {item.state !== 'confirmed' ? (
                        <button
                          type="button"
                          className={ribbonActionClass('tertiary', {
                            className: 'ribbon-icon-only',
                          })}
                          aria-label={t('pipeline.workbench.accept', {
                            field: fieldLabelForKey(item.key),
                          })}
                          title={t('pipeline.workbench.accept', {
                            field: fieldLabelForKey(item.key),
                          })}
                          disabled={saving}
                          onClick={() => {
                            accept(item);
                          }}
                        >
                          <Check size={16} strokeWidth={2} aria-hidden />
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
              {rejects.length > 0 ? (
                <div className="ribbon-gallery-section" data-testid="review-workbench-rejected">
                  <h3 className="ribbon-gallery-title">
                    {t('pipeline.workbench.rejectedSection')}
                  </h3>
                  <ul className="ribbon-gallery-list">
                    {rejects.map((item) => (
                      <li
                        key={`${item.fieldKey}:${item.valueNormalized}:${item.correctionId ?? ''}`}
                        className="ribbon-gallery-row ribbon-gallery-row--rejected"
                      >
                        <span className="ribbon-gallery-main">
                          <span className="ribbon-field-label">
                            {fieldLabelForKey(item.fieldKey)}
                          </span>
                          <span className="ribbon-field-text">
                            {item.value ?? item.valueNormalized}
                          </span>
                        </span>
                        {onUndoReject && item.correctionId ? (
                          <button
                            type="button"
                            className={ribbonActionClass('tertiary')}
                            disabled={saving}
                            data-testid="review-workbench-undo-reject"
                            onClick={() => {
                              const correctionId = item.correctionId;
                              if (correctionId) onUndoReject(correctionId);
                            }}
                          >
                            <Undo2 size={16} strokeWidth={2} aria-hidden />
                            {t('pipeline.workbench.rejectUndo')}
                          </button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p className="ribbon-gallery-keys">{t('docRibbon.fields.keys')}</p>
            </div>
          )}
        </RibbonDropdown>
        {safeKeys.length > 0 ? (
          <RibbonButton
            icon={CheckCheck}
            tier="secondary"
            label={t('docRibbon.fields.acceptSafe', { count: safeKeys.length })}
            title={t('pipeline.workbench.acceptSafe', { count: safeKeys.length })}
            disabled={saving}
            onClick={() => {
              onConfirmMany(safeKeys);
            }}
          />
        ) : null}
        {nextDocumentId ? (
          <Link
            to={reviewDocumentHref(nextDocumentId)}
            className={ribbonActionClass(openWork.isDone ? 'primary' : 'tertiary', {
              className: 'review-workbench-next ribbon-fold-early',
            })}
            aria-keyshortcuts="N"
            title={`${t('pipeline.workbench.next')} (N)`}
          >
            <ArrowRight size={16} strokeWidth={2} aria-hidden />
            <span className="ribbon-label">{t('docRibbon.fields.nextDocument')}</span>
          </Link>
        ) : (
          <Link
            to={routes.reviewQueue}
            className={ribbonActionClass('tertiary', { className: 'ribbon-fold-early' })}
            title={t('pipeline.viewer.review.queueAction')}
          >
            <ListChecks size={16} strokeWidth={2} aria-hidden />
            <span className="ribbon-label">{t('docRibbon.fields.queue')}</span>
          </Link>
        )}
      </RibbonGroup>
    </AppRibbon>
  );
}
