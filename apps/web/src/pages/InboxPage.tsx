// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Play } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { InboxTaskRow } from '../components/inbox/InboxTaskRow';
import { Button } from '../components/ui/Button';
import { MascotEmptyState } from '../components/ui/MascotEmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { Spinner } from '../components/ui/Spinner';
import { INBOX_TASK_KINDS, type InboxTaskKind, useInboxTasks } from '../lib/inbox/useInboxTasks';
import { routes } from '../lib/routes';

type InboxFilter = 'all' | InboxTaskKind;

/** Inbox: every open decision as one row with exactly one next action, filterable by kind. */
export function InboxPage() {
  const { t } = useTranslation();
  const inbox = useInboxTasks();
  const [filter, setFilter] = useState<InboxFilter>('all');
  const shown = filter === 'all' ? inbox.tasks : inbox.tasks.filter((task) => task.kind === filter);
  const processingCount = inbox.processing.length;

  return (
    <div className="page inbox-page" data-ux="page" data-testid="inbox-page">
      <PageHeader
        title={t('inbox.title')}
        description={t('inbox.lead')}
        actions={
          <>
            <Link className="btn btn-ghost btn-sm" to={`${routes.documents}?filter=in%3Ainbox`}>
              {t('inbox.showAsList')}
            </Link>
            {inbox.counts.values > 0 ? (
              <Link className="btn btn-primary btn-sm" to={routes.reviewQueue}>
                <Play size={14} strokeWidth={2} aria-hidden />
                {t('inbox.reviewInSequence')}
              </Link>
            ) : null}
          </>
        }
      />
      <div className="inbox-filters" role="group" aria-label={t('inbox.filterAria')}>
        {(['all', ...INBOX_TASK_KINDS] as const).map((kind) => {
          const count = kind === 'all' ? inbox.tasks.length : inbox.counts[kind];
          return (
            <button
              key={kind}
              type="button"
              className="chip-filter"
              aria-pressed={filter === kind}
              onClick={() => {
                setFilter(kind);
              }}
            >
              {t(`inbox.kind.${kind}`)} <span className="chip-filter-count">{count}</span>
            </button>
          );
        })}
      </div>
      {processingCount > 0 ? (
        <p className="inbox-processing" role="status">
          <Spinner size="sm" decorative />
          {t('inbox.processing', { count: processingCount })}
        </p>
      ) : null}
      {inbox.error ? (
        <div className="inbox-load-error" role="alert">
          <p className="error">{t('errors.loadFailed')}</p>
          <Button type="button" variant="secondary" size="sm" onClick={inbox.refetch}>
            {t('common.retry')}
          </Button>
        </div>
      ) : null}
      {inbox.pending ? <p className="muted">{t('inbox.loading')}</p> : null}
      {!inbox.pending && !inbox.error && shown.length === 0 ? (
        <MascotEmptyState
          title={filter === 'all' ? t('inbox.emptyTitle') : t('inbox.emptyKindTitle')}
          description={filter === 'all' ? t('inbox.emptyLead') : t('inbox.emptyKindLead')}
          actions={
            filter === 'all' ? (
              <Link className="btn btn-secondary" to={routes.documents}>
                {t('inbox.toDocuments')}
              </Link>
            ) : (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setFilter('all');
                }}
              >
                {t('inbox.showAllKinds')}
              </Button>
            )
          }
        />
      ) : null}
      {shown.length > 0 ? (
        <ul className="inbox-task-list" aria-label={t('inbox.title')}>
          {shown.map((task) => (
            <InboxTaskRow key={task.id} task={task} />
          ))}
        </ul>
      ) : null}
      {inbox.review.hasNextPage ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          loading={inbox.review.isFetchingNextPage}
          onClick={() => void inbox.review.fetchNextPage()}
        >
          {t('inbox.loadMore')}
        </Button>
      ) : null}
    </div>
  );
}
