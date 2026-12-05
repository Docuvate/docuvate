// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import { ribbonActionClass } from '../../lib/ribbonAction';
import type { StructuringPrimary } from '../../lib/structuringRibbon';
import { RibbonGroup } from '../layout/AppRibbon';
import { useAppRibbonContextSlot } from '../layout/appRibbonContext';
import { Button } from '../ui/Button';

interface StructuringContextRibbonProps {
  primary: StructuringPrimary | null;
  textDirty: boolean;
  saving: boolean;
  editMode: boolean;
  onEditModeChange: (next: boolean) => void;
  onSaveText: () => void;
  /** Table structure / selection tools own the context row while active. */
  paused?: boolean;
}

/**
 * Text-twin verbs in the context band. Overlay + structure lists share LayoutSidePanelRibbon.
 */
export function StructuringContextRibbon({
  primary,
  textDirty,
  saving,
  editMode,
  onEditModeChange,
  onSaveText,
  paused = false,
}: StructuringContextRibbonProps) {
  const slot = useAppRibbonContextSlot();
  const { t } = useTranslation();
  if (paused || !slot || primary !== 'text') return null;

  return createPortal(
    <RibbonGroup label={t('ribbon.toolsText')} showCaption={false}>
      <div className="structuring-context" data-testid="structuring-context" data-primary={primary}>
        <Button
          type="button"
          size="sm"
          variant={editMode ? 'secondary' : 'ghost'}
          className={ribbonActionClass(editMode ? 'secondary' : 'tertiary')}
          aria-pressed={editMode}
          data-testid="structuring-edit-text"
          onClick={() => {
            onEditModeChange(!editMode);
          }}
        >
          {t('documents.ribbonEditText')}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className={ribbonActionClass('secondary')}
          disabled={!textDirty || saving}
          title={textDirty ? undefined : t('documents.ribbonSaveTextUnavailable')}
          data-testid="structuring-save-text"
          onClick={onSaveText}
        >
          {saving ? t('documents.saving') : t('documents.ribbonSaveText')}
        </Button>
      </div>
    </RibbonGroup>,
    slot
  );
}
