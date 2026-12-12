// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { CircleCheck, CircleHelp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';

import { Button } from '../components/ui/Button';
import { flattenCursorPages } from '../lib/pagination/useCursorInfiniteQuery';
import { useDocumentReviewQueueInfiniteQuery } from '../lib/review/useDocumentReviewQueueInfiniteQuery';
import { routes } from '../lib/routes';
import { DocumentDetailPage } from './DocumentDetailPage';

/**
 * Review workspace: the queue of documents with open values beside the editor in review mode.
 * Decisions happen in the editor's inspector, so field saving has one implementation.
 */
export function ReviewWorkspacePage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const queue = useDocumentReviewQueueInfiniteQuery();
  const items = flattenCursorPages(queue.data?.pages);
  const open = items.filter(
    (item) => item.fieldSuggestions.length + item.labelSuggestions.length > 0
  );

  return (
    <div className="review-workspace" data-testid="review-workspace">
      <nav className="review-workspace-queue" aria-label={t('reviewWorkspace.queueAria')}>
        <p className="review-workspace-queue-head">
          {t('reviewWorkspace.openCount', { count: open.length })}
        </p>
        <ul className="review-workspace-queue-list">
          {open.map((item) => {
            const active = item.documentId === id;
            const fields = item.fieldSuggestions.length;
            const labels = item.labelSuggestions.length;
            return (
              <li key={item.documentId}>
                <Link
                  to={routes.reviewDocument(item.documentId)}
                  className={`review-workspace-item${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  <CircleHelp size={16} strokeWidth={1.9} aria-hidden />
                  <span className="review-workspace-item-text">
                    <span className="review-workspace-item-title">
                      {item.title.trim() || item.filename}
                    </span>
                    <span className="review-workspace-item-detail">
                      {[
                        fields > 0 ? t('inbox.taskFields', { count: fields }) : null,
                        labels > 0 ? t('inbox.taskLabels', { count: labels }) : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {open.length === 0 && !queue.isPending ? (
          <p className="review-workspace-done">
            <CircleCheck size={16} strokeWidth={1.9} aria-hidden />
            {t('reviewWizard.allDoneTitle')}
          </p>
        ) : null}
        {queue.hasNextPage ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            loading={queue.isFetchingNextPage}
            onClick={() => void queue.fetchNextPage()}
          >
            {t('inbox.loadMore')}
          </Button>
        ) : null}
      </nav>
      <div className="review-workspace-editor">
        <DocumentDetailPage />
      </div>
    </div>
  );
}
