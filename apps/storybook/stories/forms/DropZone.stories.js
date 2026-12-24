// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { DropZone } from '@docuvate/web-next/src/components/parts.js';
import { html } from '@docuvate/web-next/src/lib/html.js';

import { words } from '../../.storybook/globals.js';

export default {
  title: 'Forms/DropZone',
};

export const Ready = {
  parameters: { text: { de: ['Bereit'], en: ['Ready'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<${DropZone}
      title=${t('Dateien hierher ziehen', 'Drag files here')}
      busyTitle=${t('Wird hochgeladen …', 'Uploading …')}
      hint=${t('PDF, Bilder, Office und E-Mail', 'PDF, images, Office and email')}
      action=${t('Dateien auswählen', 'Choose files')}
      add=${() => {}}
    />`;
  },
};
export const Over = {
  parameters: { text: { de: ['Dateien darüber'], en: ['Files above it'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<${DropZone}
      over
      title=${t('Dateien hierher ziehen', 'Drag files here')}
      busyTitle=${t('Wird hochgeladen …', 'Uploading …')}
      hint=${t('PDF, Bilder, Office und E-Mail', 'PDF, images, Office and email')}
      action=${t('Dateien auswählen', 'Choose files')}
      add=${() => {}}
    />`;
  },
};
export const Busy = {
  parameters: { text: { de: ['Lädt hoch'], en: ['Uploading'] } },
  render: (_, context) => {
    const t = words(context);
    return html`<${DropZone}
      busy
      title=${t('Dateien hierher ziehen', 'Drag files here')}
      busyTitle=${t('Wird hochgeladen …', 'Uploading …')}
      hint=${t('PDF, Bilder, Office und E-Mail', 'PDF, images, Office and email')}
      action=${t('Dateien auswählen', 'Choose files')}
      add=${() => {}}
    />`;
  },
};
