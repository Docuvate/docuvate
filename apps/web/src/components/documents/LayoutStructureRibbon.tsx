// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { ListTree, Table2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { AppRibbon, RibbonGroup } from '../layout/AppRibbon';
import { RibbonDropdown } from '../layout/RibbonControls';
import type { LayoutSideTab } from './DocumentLayoutSidePanel';

/** Layout band: recognised tables and the outline drop from the ribbon as galleries. */
export function LayoutStructureRibbon({
  tableCount,
  renderPanel,
}: {
  tableCount: number;
  renderPanel: (tab: LayoutSideTab) => ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <AppRibbon>
      <RibbonGroup label={t('docRibbon.layout.structure')} order={2}>
        <RibbonDropdown
          icon={Table2}
          label={t('documents.layoutTabTables')}
          badge={tableCount > 0 ? String(tableCount) : undefined}
          size="wide"
          testId="ribbon-layout-tables"
        >
          {() => renderPanel('tables')}
        </RibbonDropdown>
        <RibbonDropdown
          icon={ListTree}
          label={t('documents.layoutTabOutline')}
          size="wide"
          testId="ribbon-layout-outline"
        >
          {() => renderPanel('outline')}
        </RibbonDropdown>
      </RibbonGroup>
    </AppRibbon>
  );
}
