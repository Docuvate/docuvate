// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { DocumentDto } from '@docuvate/contracts';
import { useQuery } from '@tanstack/react-query';
import { FileText, History, Inbox, ListChecks, Loader, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { InboxTaskRow } from '../components/inbox/InboxTaskRow';
import { useImportDrawer } from '../components/layout/importDrawerContext';
import { StagePill } from '../components/pipeline';
import { Button } from '../components/ui/Button';
import { MascotEmptyState } from '../components/ui/MascotEmptyState';
import { getDashboardStatistics, listDocumentsPage } from '../lib/api';
import { documentStageState, PIPELINE_HREFS } from '../lib/documentPipeline';
import { formatCustomerDate } from '../lib/formatCustomerDate';
import { useInboxTasks } from '../lib/inbox/useInboxTasks';
import { routes } from '../lib/routes';

const NEXT_TASKS_SHOWN = 7;
const RECENT_SHOWN = 6;

function documentTitle(doc: Pick<DocumentDto, 'title' | 'filename'>): string {
  return doc.title.trim() || doc.filename;
}

function ProcessingRow({ doc }: { doc: DocumentDto }) {
  const { t } = useTranslation();
  const running = doc.status === 'extracting';
  return (
    <li className="overview-job">
      <Link to={routes.document(doc.id)} className="overview-job-title">
        {documentTitle(doc)}
      </Link>
      <span className="overview-job-state">
        {running ? t('overview.jobRunning') : t('overview.jobQueued')}
      </span>
      <span className="overview-job-bar" data-running={running ? 'true' : 'false'} aria-hidden />
    </li>
  );
}

/** Overview: open decisions first, then what is running and what came in last. */
export function OverviewPage() {
  const { t, i18n } = useTranslation();
  const inbox = useInboxTasks();
  const importDrawer = useImportDrawer();
  const stats = useQuery({ queryKey: ['overview', 'statistics'], queryFn: getDashboardStatistics });
  const recent = useQuery({
    queryKey: ['overview', 'recent'],
    queryFn: () => listDocumentsPage({ sort: 'createdAt', order: 'desc', limit: RECENT_SHOWN }),
  });
  const byStatus = stats.data?.byStatus;
  const structured = byStatus?.ready ?? 0;
  const openCount = inbox.tasks.length;
  const runningCount =
    (byStatus?.extracting ?? 0) + (byStatus?.queued ?? 0) + (byStatus?.uploaded ?? 0);
  const failedCount = byStatus?.failed ?? 0;
  const numberFormat = new Intl.NumberFormat(i18n.language);

  return (
    <div className="page dashboard-page overview-page" data-ux="page" data-testid="overview-page">
      <header className="page-header overview-head">
        <div>
          <h1 className="overview-title" data-ux="page-title">
            {openCount > 0 ? t('overview.title', { count: openCount }) : t('overview.titleDone')}
          </h1>
          <p className="overview-lead">
            {stats.data
              ? t('overview.lead', {
                  count: structured,
                  formatted: numberFormat.format(structured),
                })
              : t('overview.leadLoading')}
          </p>
        </div>
        <div className="overview-actions">
          {inbox.counts.values > 0 ? (
            <Link className="btn btn-secondary" to={routes.reviewQueue}>
              <ListChecks size={16} strokeWidth={2} aria-hidden />
              {t('overview.startReview')}
            </Link>
          ) : null}
          <Button type="button" onClick={importDrawer.open}>
            <Upload size={16} strokeWidth={2} aria-hidden />
            {t('overview.import')}
          </Button>
        </div>
      </header>

      {stats.isError ? (
        <div className="dashboard-load-error overview-load-error" role="alert">
          <p>{t('pipeline.hub.loadError')}</p>
          <Button type="button" variant="secondary" size="sm" onClick={() => void stats.refetch()}>
            {t('pipeline.hub.retry')}
          </Button>
        </div>
      ) : null}

      {stats.data?.documentsTotal === 0 ? (
        <div className="dashboard-onboarding overview-onboarding">
          <MascotEmptyState
            title={t('overview.onboardingTitle')}
            description={t('overview.onboardingLead')}
            actions={
              <Button type="button" onClick={importDrawer.open}>
                <Upload size={16} strokeWidth={2} aria-hidden />
                {t('overview.onboardingAction')}
              </Button>
            }
          />
        </div>
      ) : null}

      <div className="overview-stats">
        <Link className="overview-stat" to={routes.documents}>
          <span className="overview-stat-value">
            {stats.data ? numberFormat.format(stats.data.documentsTotal) : '–'}
          </span>
          <span className="overview-stat-label">{t('overview.statDocuments')}</span>
        </Link>
        <Link
          className="overview-stat"
          to={routes.inbox}
          data-tone={openCount > 0 ? 'accent' : undefined}
        >
          <span className="overview-stat-value">{numberFormat.format(openCount)}</span>
          <span className="overview-stat-label">{t('overview.statOpen')}</span>
        </Link>
        <Link className="overview-stat" to={PIPELINE_HREFS.structuring}>
          <span className="overview-stat-value">{numberFormat.format(runningCount)}</span>
          <span className="overview-stat-label">{t('overview.statRunning')}</span>
        </Link>
        <Link
          className="overview-stat"
          to={PIPELINE_HREFS.failed}
          data-tone={failedCount > 0 ? 'danger' : undefined}
        >
          <span className="overview-stat-value">{numberFormat.format(failedCount)}</span>
          <span className="overview-stat-label">{t('overview.statFailed')}</span>
        </Link>
      </div>

      <div className="overview-grid">
        <section className="overview-panel" aria-labelledby="overview-next">
          <h2 id="overview-next" className="overview-panel-head">
            <Inbox size={16} strokeWidth={1.9} aria-hidden />
            {t('overview.next')}
            <Link className="overview-panel-link" to={routes.inbox}>
              {t('overview.allInInbox')}
            </Link>
          </h2>
          {inbox.tasks.length > 0 ? (
            <ul className="inbox-task-list inbox-task-list--flat">
              {inbox.tasks.slice(0, NEXT_TASKS_SHOWN).map((task) => (
                <InboxTaskRow key={task.id} task={task} />
              ))}
            </ul>
          ) : inbox.pending ? (
            <p className="overview-panel-empty">{t('inbox.loading')}</p>
          ) : (
            <MascotEmptyState title={t('inbox.emptyTitle')} description={t('inbox.emptyLead')} />
          )}
        </section>

        <div className="overview-side">
          <section className="overview-panel" aria-labelledby="overview-processing">
            <h2 id="overview-processing" className="overview-panel-head">
              <Loader size={16} strokeWidth={1.9} aria-hidden />
              {t('overview.processing')}
            </h2>
            {inbox.processing.length > 0 ? (
              <ul className="overview-job-list">
                {inbox.processing.map((doc) => (
                  <ProcessingRow key={doc.id} doc={doc} />
                ))}
              </ul>
            ) : (
              <p className="overview-panel-empty">{t('overview.nothingRunning')}</p>
            )}
          </section>

          <section className="overview-panel" aria-labelledby="overview-recent">
            <h2 id="overview-recent" className="overview-panel-head">
              <History size={16} strokeWidth={1.9} aria-hidden />
              {t('overview.recent')}
            </h2>
            {recent.data && recent.data.items.length > 0 ? (
              <ul className="overview-recent-list">
                {recent.data.items.map((doc) => (
                  <li key={doc.id}>
                    <Link to={routes.document(doc.id)} className="overview-recent">
                      <FileText size={16} strokeWidth={1.9} aria-hidden />
                      <span className="overview-recent-text">
                        <span className="overview-recent-title">{documentTitle(doc)}</span>
                        <span className="overview-recent-meta">
                          {formatCustomerDate(doc.createdAt, i18n.language)}
                        </span>
                      </span>
                      <StagePill state={documentStageState(doc)} status={doc.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="overview-panel-empty">
                {recent.isPending ? t('inbox.loading') : t('overview.noDocuments')}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
