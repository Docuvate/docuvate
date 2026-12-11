// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentDto, FolderDto } from '@docuvate/contracts';
import { Copy, FolderOpen, NotebookPen, Tags } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { formatDocumentMetadataFileSummary } from '../../lib/documentMetadataFileLine';
import { AppRibbon, RibbonGroup } from '../layout/AppRibbon';
import { RibbonDropdown } from '../layout/RibbonControls';
import { LocalizedDateInput } from '../ui/LocalizedDateInput';
import { Select } from '../ui/Select';
import { DocumentLabelSuggestionChips } from './DocumentLabelSuggestionChips';
import { DuplicateCandidatesPanel } from './DuplicateCandidatesPanel';
import { LabelPanel } from './LabelPanel';
import { LabelPlacementHints } from './LabelPlacementHints';

/** Labels band: accept suggestions in place, edit the assigned labels in a gallery. */
export function DocumentLabelsRibbon({
  doc,
  saving,
  onUpdated,
  onDocumentChange,
}: {
  doc: DocumentDto;
  saving: boolean;
  onUpdated: () => void | Promise<void>;
  onDocumentChange: (doc: DocumentDto) => void;
}) {
  const { t } = useTranslation();
  const assigned = new Set(doc.tags.map((tag) => tag.id));
  const open = (doc.tagSuggestions ?? []).filter((item) => !assigned.has(item.tag.id));
  return (
    <AppRibbon>
      <RibbonGroup label={t('docRibbon.labels.suggestions')} order={1}>
        {open.length > 0 ? (
          <div className="ribbon-chips" data-testid="ribbon-label-suggestions">
            <DocumentLabelSuggestionChips
              documentId={doc.id}
              suggestions={doc.tagSuggestions ?? []}
              assignedTagIds={assigned}
              disabled={saving}
              onUpdated={onUpdated}
            />
          </div>
        ) : (
          <span className="ribbon-note">{t('docRibbon.labels.noSuggestions')}</span>
        )}
      </RibbonGroup>
      <RibbonGroup label={t('docRibbon.labels.assigned')} order={2}>
        <div className="ribbon-chips" aria-label={t('docRibbon.labels.assigned')}>
          {doc.tags.length === 0 ? (
            <span className="ribbon-note">{t('docRibbon.labels.none')}</span>
          ) : (
            doc.tags.slice(0, 4).map((tag) => (
              <span key={tag.id} className="ribbon-chip">
                {tag.name}
              </span>
            ))
          )}
          {doc.tags.length > 4 ? (
            <span className="ribbon-note">+{doc.tags.length - 4}</span>
          ) : null}
        </div>
        <RibbonDropdown
          icon={Tags}
          label={t('docRibbon.labels.edit')}
          size="wide"
          testId="ribbon-labels-edit"
        >
          {() => (
            <div className="ribbon-gallery">
              <LabelPanel document={doc} onUpdated={onDocumentChange} />
              <LabelPlacementHints document={doc} />
            </div>
          )}
        </RibbonDropdown>
      </RibbonGroup>
    </AppRibbon>
  );
}

interface DetailsRibbonProps {
  doc: DocumentDto;
  title: string;
  documentDate: string;
  documentDateAutoFilled: boolean;
  notes: string;
  folderId: string;
  folders: FolderDto[];
  /** Saving state of the metadata; changes save on their own (no save bar). */
  status: 'idle' | 'saving' | 'saved' | 'error';
  onTitleChange: (value: string) => void;
  onDocumentDateChange: (value: string) => void;
  onClearAutoDocumentDate: () => void;
  onNotesChange: (value: string) => void;
  onFolderIdChange: (value: string) => void;
  /** Commit pending text edits now (blur, Enter). */
  onCommit: () => void;
  extensionPanels?: ReactNode;
}

/** Details band: title, date and folder edit in the band and save themselves. */
export function DocumentDetailsRibbon(props: DetailsRibbonProps) {
  const { t, i18n } = useTranslation();
  const folderOptions = [
    { value: '', label: t('documents.metadataNoFolder') },
    ...props.folders.map((folder) => ({ value: folder.id, label: folder.name })),
  ];
  const statusText =
    props.status === 'saving'
      ? t('documents.saving')
      : props.status === 'saved'
        ? t('docRibbon.details.saved')
        : props.status === 'error'
          ? t('docRibbon.details.failed')
          : '';
  return (
    <AppRibbon>
      <RibbonGroup label={t('docRibbon.details.document')} order={1}>
        <label className="ribbon-field-input">
          <span className="ribbon-field-label">{t('documents.metadataTitle')}</span>
          <input
            className="input ribbon-input ribbon-input--wide"
            value={props.title}
            required
            data-testid="ribbon-details-title"
            onChange={(event) => {
              props.onTitleChange(event.target.value);
            }}
            onBlur={props.onCommit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                props.onCommit();
              }
            }}
          />
        </label>
        <div className="ribbon-field-input">
          <span className="ribbon-field-label">
            {t('documents.metadataDocumentDate')}
            {props.documentDateAutoFilled ? (
              <button
                type="button"
                className="ribbon-inline-link"
                title={t('documents.metadataDocumentDateAuto')}
                onClick={props.onClearAutoDocumentDate}
              >
                {t('documents.metadataDocumentDateAutoUndo')}
              </button>
            ) : null}
          </span>
          <LocalizedDateInput value={props.documentDate} onChange={props.onDocumentDateChange} />
        </div>
      </RibbonGroup>
      <RibbonGroup label={t('docRibbon.details.filing')} order={2}>
        <div className="ribbon-field-input">
          <span className="ribbon-field-label">
            <FolderOpen size={12} strokeWidth={2} aria-hidden /> {t('documents.metadataFolder')}
          </span>
          <Select
            value={props.folderId}
            onChange={props.onFolderIdChange}
            options={folderOptions}
            aria-label={t('documents.metadataFolderAria')}
          />
        </div>
        <RibbonDropdown
          icon={NotebookPen}
          label={t('documents.metadataNotes')}
          badge={props.notes.trim() ? '•' : undefined}
          foldEarly
          testId="ribbon-details-notes"
        >
          {() => (
            <div className="ribbon-gallery">
              <textarea
                className="textarea"
                rows={6}
                value={props.notes}
                aria-label={t('documents.metadataNotes')}
                onChange={(event) => {
                  props.onNotesChange(event.target.value);
                }}
                onBlur={props.onCommit}
              />
            </div>
          )}
        </RibbonDropdown>
      </RibbonGroup>
      <RibbonGroup label={t('docRibbon.details.related')} order={3}>
        <RibbonDropdown
          icon={Copy}
          label={t('docRibbon.details.duplicates')}
          size="wide"
          foldEarly
          testId="ribbon-details-duplicates"
        >
          {() => (
            <div className="ribbon-gallery">
              <DuplicateCandidatesPanel documentId={props.doc.id} />
              <p className="ribbon-gallery-keys">
                {formatDocumentMetadataFileSummary(props.doc, t, i18n.language)}
              </p>
            </div>
          )}
        </RibbonDropdown>
        {props.extensionPanels}
      </RibbonGroup>
      {statusText ? (
        <RibbonGroup label={t('docRibbon.details.state')} order={4}>
          <span
            className={`ribbon-note ribbon-save-state ribbon-save-state--${props.status}`}
            aria-live="polite"
            data-testid="ribbon-details-status"
          >
            {statusText}
          </span>
        </RibbonGroup>
      ) : null}
    </AppRibbon>
  );
}
