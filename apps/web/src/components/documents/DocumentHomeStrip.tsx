// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { LayoutTemplate, ListChecks, type LucideIcon, ScanText } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { AspectStatus, StructuringAspect } from '../../lib/structuringAspects';
import { ribbonActionClass } from '../../lib/ribbonAction';
import { Button } from '../ui/Button';

/**
 * Home jumps only — not page tools.
 * Drawing a table lives on the left rail; the table *list* lives in the inspector.
 */
const HOME_JUMPS: readonly {
  aspect: StructuringAspect;
  icon: LucideIcon;
  testId: string;
  labelKey: string;
}[] = [
  {
    aspect: 'fields',
    icon: ListChecks,
    testId: 'structuring-primary-fields',
    labelKey: 'documents.homeStrip.fields',
  },
  {
    aspect: 'layout',
    icon: LayoutTemplate,
    testId: 'structuring-primary-layout',
    labelKey: 'documents.homeStrip.page',
  },
  {
    aspect: 'text',
    icon: ScanText,
    testId: 'structuring-primary-text',
    labelKey: 'documents.homeStrip.text',
  },
];

interface DocumentHomeStripProps {
  statuses: readonly AspectStatus[];
  active: StructuringAspect | null;
  onOpen: (aspect: StructuringAspect) => void;
  /**
   * When false, `active === 'table'` does not highlight Seite — table has its own
   * contextual tab (Word-style Table Tools).
   */
  mapTableToLayout?: boolean;
}

/**
 * Home command strip: Fields / Page / Text twin.
 * Left rail = draw tools (incl. Tabelle). Inspector = list of found tables.
 */
export function DocumentHomeStrip({
  statuses,
  active,
  onOpen,
  mapTableToLayout = true,
}: DocumentHomeStripProps) {
  const { t } = useTranslation();
  const byAspect = new Map(statuses.map((status) => [status.aspect, status]));

  return (
    <div
      className="document-home-strip"
      role="toolbar"
      aria-label={t('documents.homeStrip.aria')}
      data-testid="document-home-strip"
    >
      {HOME_JUMPS.map((jump) => {
        const status = byAspect.get(jump.aspect);
        if (!status || status.state === 'unavailable' || status.state === 'unknown') {
          return null;
        }
        const Icon = jump.icon;
        const name = t(jump.labelKey);
        const openCount =
          status.state === 'open' && status.open != null && status.open > 0 ? status.open : null;
        const selected =
          active === jump.aspect ||
          (mapTableToLayout && jump.aspect === 'layout' && active === 'table');
        return (
          <Button
            key={jump.aspect}
            type="button"
            role="tab"
            size="sm"
            variant={selected ? 'secondary' : 'ghost'}
            className={`document-home-strip-btn ${ribbonActionClass(
              selected ? 'secondary' : 'tertiary'
            )}${openCount != null ? ' document-home-strip-btn--open' : ''}`}
            aria-selected={selected}
            aria-label={name}
            data-testid={jump.testId}
            data-aspect={jump.aspect}
            data-aspect-state={status.state}
            onClick={() => {
              onOpen(jump.aspect);
            }}
          >
            <Icon size={16} strokeWidth={2} aria-hidden />
            <span className="document-home-strip-name">{name}</span>
            {openCount != null ? (
              <span className="document-ribbon-tab-badge document-ribbon-tab-badge--open">
                {openCount}
              </span>
            ) : null}
          </Button>
        );
      })}
    </div>
  );
}
