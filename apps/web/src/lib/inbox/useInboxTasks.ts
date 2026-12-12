// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentDto, DocumentReviewQueueItemDto, DuplicateSetDto } from '@docuvate/contracts';
import { useQuery } from '@tanstack/react-query';

import { listDocumentsPage, listDuplicateSetsPage } from '../api';
import { flattenCursorPages } from '../pagination/useCursorInfiniteQuery';
import { useDocumentReviewQueueInfiniteQuery } from '../review/useDocumentReviewQueueInfiniteQuery';

/** Query keys share the `inbox` prefix so one invalidation refreshes every view of open work. */
export const INBOX_QUERY_PREFIX = 'inbox';
const TASK_LIST_LIMIT = 50;
const PROCESSING_POLL_MS = 5000;

export type InboxTaskKind = 'failed' | 'duplicate' | 'values' | 'labels';

export type InboxTask =
  | { kind: 'failed'; id: string; title: string; doc: DocumentDto }
  | { kind: 'duplicate'; id: string; title: string; set: DuplicateSetDto }
  | {
      kind: 'values' | 'labels';
      id: string;
      title: string;
      item: DocumentReviewQueueItemDto;
    };

/** Order in which kinds appear: what blocks structuring first. */
export const INBOX_TASK_KINDS: readonly InboxTaskKind[] = [
  'failed',
  'duplicate',
  'values',
  'labels',
];

function documentTitle(doc: { title: string; filename: string }): string {
  return doc.title.trim() || doc.filename;
}

function buildInboxTasks(
  failed: readonly DocumentDto[],
  duplicates: readonly DuplicateSetDto[],
  review: readonly DocumentReviewQueueItemDto[]
): InboxTask[] {
  const tasks: InboxTask[] = failed.map((doc) => ({
    kind: 'failed',
    id: `failed:${doc.id}`,
    title: documentTitle(doc),
    doc,
  }));
  for (const set of duplicates) {
    const first = set.documents.at(0);
    if (!first) continue;
    tasks.push({
      kind: 'duplicate',
      id: `duplicate:${set.setId}`,
      title: documentTitle(first),
      set,
    });
  }
  for (const item of review) {
    if (item.fieldSuggestions.length > 0) {
      tasks.push({
        kind: 'values',
        id: `values:${item.documentId}`,
        title: documentTitle(item),
        item,
      });
    } else if (item.labelSuggestions.length > 0) {
      tasks.push({
        kind: 'labels',
        id: `labels:${item.documentId}`,
        title: documentTitle(item),
        item,
      });
    }
  }
  return tasks;
}

function countInboxTasks(tasks: readonly InboxTask[]): Record<InboxTaskKind, number> {
  const counts: Record<InboxTaskKind, number> = { failed: 0, duplicate: 0, values: 0, labels: 0 };
  for (const task of tasks) counts[task.kind] += 1;
  return counts;
}

/** Every open decision in the workspace, plus what is being processed right now. */
export function useInboxTasks() {
  const review = useDocumentReviewQueueInfiniteQuery();
  const failed = useQuery({
    queryKey: [INBOX_QUERY_PREFIX, 'failed-documents'],
    queryFn: () => listDocumentsPage({ status: 'failed', limit: TASK_LIST_LIMIT }),
  });
  const duplicates = useQuery({
    queryKey: [INBOX_QUERY_PREFIX, 'duplicate-sets'],
    queryFn: () => listDuplicateSetsPage({ limit: TASK_LIST_LIMIT }),
  });
  const processing = useQuery({
    queryKey: [INBOX_QUERY_PREFIX, 'processing-documents'],
    queryFn: async () => {
      const [extracting, queued] = await Promise.all([
        listDocumentsPage({ status: 'extracting', limit: TASK_LIST_LIMIT }),
        listDocumentsPage({ status: 'queued', limit: TASK_LIST_LIMIT }),
      ]);
      return [...extracting.items, ...queued.items];
    },
    refetchInterval: (query) => ((query.state.data?.length ?? 0) > 0 ? PROCESSING_POLL_MS : false),
  });

  const failedDocs = failed.data?.items ?? [];
  const tasks = buildInboxTasks(
    failedDocs,
    duplicates.data?.items ?? [],
    flattenCursorPages(review.data?.pages)
  );
  return {
    tasks,
    counts: countInboxTasks(tasks),
    processing: processing.data ?? [],
    failedDocs,
    pending: (review.isPending || failed.isPending || duplicates.isPending) && tasks.length === 0,
    error: review.isError || failed.isError || duplicates.isError,
    review,
    refetch: () => {
      void review.refetch();
      void failed.refetch();
      void duplicates.refetch();
    },
  };
}
