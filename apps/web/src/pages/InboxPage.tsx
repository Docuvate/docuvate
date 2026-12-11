// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentDto, DocumentReviewQueueItemDto } from '@docuvate/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Check, Copy, ListChecks, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { Spinner } from '../components/ui/Spinner';
import { listDocumentsPage, requeueDocumentExtraction } from '../lib/api';
import { formatUserFacingError } from '../lib/apiErrors';
import { flattenCursorPages } from '../lib/pagination/useCursorInfiniteQuery';
import { useDocumentReviewQueueInfiniteQuery } from '../lib/review/useDocumentReviewQueueInfiniteQuery';
import { routes } from '../lib/routes';

const FAILED_QUERY_KEY = ['inbox', 'failed-documents'] as const;
const PROCESSING_QUERY_KEY = ['inbox', 'processing-documents'] as const;
const TASK_LIST_LIMIT = 50;

type InboxTask =
  | { kind: 'failed'; id: string; title: string; doc: DocumentDto }
  | { kind: 'duplicate'; id: string; title: string; item: DocumentReviewQueueItemDto }
  | { kind: 'review'; id: string; title: string; item: DocumentReviewQueueItemDto };

function documentTitle(doc: { title: string; filename: string }): string {
  return doc.title.trim() || doc.filename;
}

/** One row per decision, most urgent first: failed recognition, duplicates, then open values. */
function buildTasks(
  failed: readonly DocumentDto[],
  review: readonly DocumentReviewQueueItemDto[]
): InboxTask[] {
  const tasks: InboxTask[] = failed.map((doc) => ({
    kind: 'failed',
    id: `failed:${doc.id}`,
    title: documentTitle(doc),
    doc,
  }));
  for (const item of review) {
    if (item.duplicateStack?.pendingReview) {
      tasks.push({
        kind: 'duplicate',
        id: `duplicate:${item.documentId}`,
        title: documentTitle(item),
        item,
      });
    }
  }
  for (const item of review) {
    if (item.fieldSuggestions.length + item.labelSuggestions.length > 0) {
      tasks.push({
        kind: 'review',
        id: `review:${item.documentId}`,
        title: documentTitle(item),
        item,
      });
    }
  }
  return tasks;
}

const TASK_ICON: Record<InboxTask['kind'], LucideIcon> = {
  failed: AlertTriangle,
  duplicate: Copy,
  review: ListChecks,
};

function TaskRow({ task }: { task: InboxTask }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const Icon = TASK_ICON[task.kind];

  async function retry(documentId: string) {
    setBusy(true);
    setError(null);
    try {
      await requeueDocumentExtraction(documentId);
      await queryClient.invalidateQueries({ queryKey: ['inbox'] });
    } catch (err) {
      setError(formatUserFacingError(err, 'documents.reprocessFailed'));
    } finally {
      setBusy(false);
    }
  }

  let detail: string;
  let action: React.ReactNode;
  if (task.kind === 'failed') {
    detail = t('inbox.taskFailed');
    action = (
      <Button
        type="button"
        size="sm"
        variant="secondary"
        loading={busy}
        onClick={() => void retry(task.doc.id)}
      >
        {t('inbox.retryRecognition')}
      </Button>
    );
  } else if (task.kind === 'duplicate') {
    detail = t('inbox.taskDuplicate', { count: task.item.duplicateStack?.versionCount ?? 2 });
    action = (
      <Link className="btn btn-secondary btn-sm" to={routes.duplicates}>
        {t('inbox.openDuplicates')}
      </Link>
    );
  } else {
    detail = [
      task.item.fieldSuggestions.length > 0
        ? t('inbox.taskFields', { count: task.item.fieldSuggestions.length })
        : null,
      task.item.labelSuggestions.length > 0
        ? t('inbox.taskLabels', { count: task.item.labelSuggestions.length })
        : null,
    ]
      .filter(Boolean)
      .join(' · ');
    action = (
      <Link
        className="btn btn-primary btn-sm"
        to={`${routes.document(task.item.documentId)}?review=1`}
      >
        {t('inbox.review')}
      </Link>
    );
  }

  const documentId = task.kind === 'failed' ? task.doc.id : task.item.documentId;
  return (
    <li className="inbox-task" data-kind={task.kind}>
      <span className="inbox-task-icon" aria-hidden>
        <Icon size={18} strokeWidth={1.75} />
      </span>
      <div className="inbox-task-text">
        <Link className="inbox-task-title" to={routes.document(documentId)}>
          {task.title}
        </Link>
        <span className="inbox-task-detail">{detail}</span>
        {error ? (
          <span className="inbox-task-error" role="alert">
            {error}
          </span>
        ) : null}
      </div>
      <div className="inbox-task-action">{action}</div>
    </li>
  );
}

/** Inbox: every open decision as one row with exactly one next action. */
export function InboxPage() {
  const { t } = useTranslation();
  const review = useDocumentReviewQueueInfiniteQuery();
  const failed = useQuery({
    queryKey: FAILED_QUERY_KEY,
    queryFn: () => listDocumentsPage({ status: 'failed', limit: TASK_LIST_LIMIT }),
  });
  const processing = useQuery({
    queryKey: PROCESSING_QUERY_KEY,
    queryFn: () => listDocumentsPage({ status: 'extracting', limit: TASK_LIST_LIMIT }),
    refetchInterval: (query) => ((query.state.data?.items.length ?? 0) > 0 ? 5000 : false),
  });

  const reviewItems = flattenCursorPages(review.data?.pages);
  const tasks = buildTasks(failed.data?.items ?? [], reviewItems);
  const processingCount = processing.data?.items.length ?? 0;
  const loading = (review.isPending || failed.isPending) && tasks.length === 0;
  const loadError = review.isError || failed.isError;

  return (
    <div className="page inbox-page" data-ux="page" data-testid="inbox-page">
      <PageHeader
        title={t('inbox.title')}
        description={
          tasks.length > 0 ? t('inbox.openCount', { count: tasks.length }) : t('inbox.lead')
        }
        actions={
          <Link className="btn btn-ghost btn-sm" to={`${routes.documents}?filter=in%3Ainbox`}>
            {t('inbox.showAsList')}
          </Link>
        }
      />
      {processingCount > 0 ? (
        <p className="inbox-processing" role="status">
          <Spinner size="sm" decorative />
          {t('inbox.processing', { count: processingCount })}
        </p>
      ) : null}
      {loadError ? (
        <div className="inbox-load-error" role="alert">
          <p className="error">{t('errors.loadFailed')}</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              void review.refetch();
              void failed.refetch();
            }}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : null}
      {loading ? <p className="muted">{t('inbox.loading')}</p> : null}
      {!loading && !loadError && tasks.length === 0 ? (
        <EmptyState
          icon={Check}
          title={t('inbox.emptyTitle')}
          description={t('inbox.emptyLead')}
          actions={
            <Link className="btn btn-secondary" to={routes.documents}>
              {t('inbox.toDocuments')}
            </Link>
          }
        />
      ) : null}
      {tasks.length > 0 ? (
        <ul className="inbox-task-list" aria-label={t('inbox.title')}>
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </ul>
      ) : null}
      {review.hasNextPage ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          loading={review.isFetchingNextPage}
          onClick={() => void review.fetchNextPage()}
        >
          {t('inbox.loadMore')}
        </Button>
      ) : null}
    </div>
  );
}
