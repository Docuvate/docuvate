// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Bell } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { useInboxTasks } from '../../lib/inbox/useInboxTasks';
import { routes } from '../../lib/routes';

/** What is running and what failed, without leaving the page. */
export function ActivityMenu() {
  const { t } = useTranslation();
  const { processing, failedDocs } = useInboxTasks();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const entries = [
    ...failedDocs.map((doc) => ({ doc, state: t('activity.failed'), failed: true })),
    ...processing.map((doc) => ({
      doc,
      state: doc.status === 'extracting' ? t('activity.running') : t('activity.queued'),
      failed: false,
    })),
  ];

  return (
    <div className="activity-menu" ref={rootRef}>
      <button
        type="button"
        className="topbar-icon-btn activity-menu-trigger"
        aria-label={t('activity.title')}
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
        }}
      >
        <Bell size={18} strokeWidth={1.9} aria-hidden />
        {failedDocs.length > 0 ? <span className="activity-menu-dot" aria-hidden /> : null}
      </button>
      {open ? (
        <div className="activity-menu-panel" role="region" aria-label={t('activity.title')}>
          <p className="activity-menu-head">{t('activity.title')}</p>
          {entries.length === 0 ? (
            <p className="activity-menu-empty">{t('activity.empty')}</p>
          ) : (
            <ul className="activity-menu-list">
              {entries.map(({ doc, state, failed }) => (
                <li key={doc.id}>
                  <Link
                    to={routes.document(doc.id)}
                    className="activity-menu-item"
                    onClick={() => {
                      setOpen(false);
                    }}
                  >
                    <span className="activity-menu-title">{doc.title.trim() || doc.filename}</span>
                    <span className="activity-menu-state" data-failed={failed ? 'true' : undefined}>
                      {state}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
