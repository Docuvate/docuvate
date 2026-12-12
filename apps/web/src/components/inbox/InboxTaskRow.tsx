// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Copy, ListChecks, type LucideIcon, Tags } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { requeueDocumentExtraction } from '../../lib/api';
import { formatUserFacingError } from '../../lib/apiErrors';
import { INBOX_QUERY_PREFIX, type InboxTask } from '../../lib/inbox/useInboxTasks';
import { routes } from '../../lib/routes';
import { Button } from '../ui/Button';

const TASK_ICON: Record<InboxTask['kind'], LucideIcon> = {
  failed: AlertTriangle,
  duplicate: Copy,
  values: ListChecks,
  labels: Tags,
};

function taskDocumentId(task: InboxTask): string {
  if (task.kind === 'failed') return task.doc.id;
  if (task.kind === 'duplicate') return task.set.documents[0]?.documentId ?? '';
  return task.item.documentId;
}

/** One open decision: what it is, why, and exactly one action. */
export function InboxTaskRow({ task }: { task: InboxTask }) {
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
      await queryClient.invalidateQueries({ queryKey: [INBOX_QUERY_PREFIX] });
    } catch (err) {
      setError(formatUserFacingError(err, 'documents.reprocessFailed'));
    } finally {
      setBusy(false);
    }
  }

  let detail: string;
  let action: ReactNode;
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
    detail = t('inbox.taskDuplicate', {
      count: task.set.documents.length,
      percent: task.set.similarityPercent,
    });
    action = (
      <Link className="btn btn-secondary btn-sm" to={routes.duplicates}>
        {t('inbox.openDuplicates')}
      </Link>
    );
  } else {
    const fields = task.item.fieldSuggestions.length;
    const labels = task.item.labelSuggestions.length;
    detail = [
      fields > 0 ? t('inbox.taskFields', { count: fields }) : null,
      labels > 0 ? t('inbox.taskLabels', { count: labels }) : null,
    ]
      .filter(Boolean)
      .join(' · ');
    action = (
      <Link
        className="btn btn-secondary btn-sm"
        to={`${routes.document(task.item.documentId)}?review=1`}
      >
        {t('inbox.review')}
      </Link>
    );
  }

  return (
    <li className="inbox-task" data-kind={task.kind}>
      <span className="inbox-task-icon" aria-hidden>
        <Icon size={16} strokeWidth={1.9} />
      </span>
      <div className="inbox-task-text">
        <Link className="inbox-task-title" to={routes.document(taskDocumentId(task))}>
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
