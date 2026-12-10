// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/**
 * Web entry of the sample extension, built into the bundle through DOCUVATE_WEB_EXTENSION.
 */
import {
  apiRequest,
  Card,
  SettingsSectionLayout,
  type WebExtension,
} from '@docuvate/web/extension';
import { FlaskConical } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

function SamplePage() {
  const { t } = useTranslation();
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    void apiRequest<{ count: number }>('/extension-sample/notes/count')
      .then((body) => {
        setCount(body.count);
      })
      .catch(() => {
        setCount(null);
      });
  }, []);
  return (
    <div className="page" data-ux="page">
      <h1 data-ux="page-title">{t('extensionSample.title')}</h1>
      <p data-testid="extension-sample-marker">
        {t('extensionSample.notes', { count: count ?? 0 })}
      </p>
    </div>
  );
}

function SampleSettingsPage() {
  const { t } = useTranslation();
  return (
    <SettingsSectionLayout sectionTitle={t('extensionSample.settingsTab')}>
      <Card>{t('extensionSample.settingsLead')}</Card>
    </SettingsSectionLayout>
  );
}

const extension: WebExtension = {
  routes: [
    { path: '/extension-sample', element: <SamplePage /> },
    { path: '/settings/extension-sample', element: <SampleSettingsPage /> },
  ],
  navItems: [{ to: '/extension-sample', labelKey: 'extensionSample.nav', icon: FlaskConical }],
  settingsTabs: [{ to: '/settings/extension-sample', labelKey: 'extensionSample.settingsTab' }],
  documentPanels: [
    {
      id: 'sample',
      labelKey: 'extensionSample.panel',
      render: ({ document }) => <p>{document.title}</p>,
    },
  ],
  translations: {
    de: {
      extensionSample: {
        nav: 'Beispiel',
        title: 'Beispiel-Erweiterung',
        notes: '{{count}} Notizen',
        settingsTab: 'Beispiel',
        settingsLead: 'Einstellungen der Beispiel-Erweiterung.',
        panel: 'Beispiel',
      },
    },
    en: {
      extensionSample: {
        nav: 'Sample',
        title: 'Sample extension',
        notes: '{{count}} notes',
        settingsTab: 'Sample',
        settingsLead: 'Settings of the sample extension.',
        panel: 'Sample',
      },
    },
  },
};

export default extension;
