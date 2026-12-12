// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useQueryClient } from '@tanstack/react-query';
import { Plug } from 'lucide-react';
import { useId, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { resolveLibraryDropTarget } from '../../lib/documentUploadAssignment';
import { INBOX_QUERY_PREFIX } from '../../lib/inbox/useInboxTasks';
import { routes } from '../../lib/routes';
import { Dialog, DialogBody, DialogHeader } from '../ui/Dialog';
import { DocumentUploadProvider, UploadFileTrigger, UploadQueueList } from '../upload';

interface ImportDrawerProps {
  open: boolean;
  onClose: () => void;
}

/** Import from anywhere: pick files; running sources are one click away. */
export function ImportDrawer({ open, onClose }: ImportDrawerProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const queryClient = useQueryClient();
  const dropTarget = useMemo(
    () => resolveLibraryDropTarget({ mode: 'all', filters: {}, folders: [] }),
    []
  );

  return (
    <Dialog open={open} onCancel={onClose} className="import-drawer" aria-labelledby={titleId}>
      <DialogHeader title={t('importDrawer.title')} titleId={titleId} onClose={onClose} />
      <DialogBody>
        <DocumentUploadProvider
          dropTarget={dropTarget}
          onUploaded={() => {
            void queryClient.invalidateQueries({ queryKey: [INBOX_QUERY_PREFIX] });
            void queryClient.invalidateQueries({ queryKey: ['overview'] });
          }}
        >
          <div className="import-drawer-drop">
            <p className="import-drawer-hint">{t('importDrawer.hint')}</p>
            <UploadFileTrigger variant="primary" icon />
          </div>
          <UploadQueueList className="import-drawer-queue" />
        </DocumentUploadProvider>
        <Link className="import-drawer-sources" to={routes.settingsConnectors} onClick={onClose}>
          <Plug size={16} strokeWidth={1.9} aria-hidden />
          {t('importDrawer.sources')}
        </Link>
      </DialogBody>
    </Dialog>
  );
}
