// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { routes } from './routes';

export type SidebarIconName =
  | 'home'
  | 'inbox'
  | 'documents'
  | 'review'
  | 'duplicates'
  | 'labels'
  | 'schemas'
  | 'views'
  | 'connectors'
  | 'settings';

interface SidebarItem {
  id: string;
  to: string;
  labelKey: string;
  icon: SidebarIconName;
  /** Whether the current location belongs to this entry. */
  isActive: (pathname: string, search: string) => boolean;
  /** Open work shown as a number next to the entry. */
  count?: 'inbox' | 'review' | 'duplicates';
}

interface SidebarGroup {
  id: 'workspace' | 'knowledge' | 'system';
  labelKey: string;
  items: readonly SidebarItem[];
}

/** Docked sidebar: every entry leads to an existing page; groups follow the product layers. */
export const SIDEBAR_GROUPS: readonly SidebarGroup[] = [
  {
    id: 'workspace',
    labelKey: 'nav.groupWorkspace',
    items: [
      {
        id: 'home',
        to: routes.home,
        labelKey: 'nav.overview',
        icon: 'home',
        isActive: (pathname) => pathname === routes.home,
      },
      {
        id: 'inbox',
        to: routes.inbox,
        labelKey: 'nav.inbox',
        icon: 'inbox',
        isActive: (pathname) => pathname === routes.inbox,
        count: 'inbox',
      },
      {
        id: 'documents',
        to: routes.documents,
        labelKey: 'nav.documents',
        icon: 'documents',
        isActive: (pathname) =>
          pathname === routes.documents ||
          pathname.startsWith(routes.filesystem) ||
          (pathname.startsWith(`${routes.documents}/`) &&
            pathname !== routes.duplicates &&
            pathname !== routes.savedViews),
      },
      {
        id: 'review',
        to: routes.reviewQueue,
        labelKey: 'nav.review',
        icon: 'review',
        isActive: (pathname) =>
          pathname === routes.reviewQueue || pathname.startsWith(`${routes.reviewQueue}/`),
        count: 'review',
      },
      {
        id: 'duplicates',
        to: routes.duplicates,
        labelKey: 'nav.duplicates',
        icon: 'duplicates',
        isActive: (pathname) => pathname === routes.duplicates,
        count: 'duplicates',
      },
    ],
  },
  {
    id: 'knowledge',
    labelKey: 'nav.groupKnowledge',
    items: [
      {
        id: 'schemas',
        to: routes.schemas,
        labelKey: 'nav.schemas',
        icon: 'schemas',
        isActive: (pathname) =>
          pathname.startsWith(routes.schemas) ||
          pathname.startsWith(routes.structureRecognizedFields),
      },
      {
        id: 'labels',
        to: routes.structureLabels,
        labelKey: 'nav.labels',
        icon: 'labels',
        isActive: (pathname) => pathname.startsWith(routes.structureLabels),
      },
      {
        id: 'views',
        to: routes.savedViews,
        labelKey: 'nav.views',
        icon: 'views',
        isActive: (pathname) => pathname === routes.savedViews,
      },
    ],
  },
  {
    id: 'system',
    labelKey: 'nav.groupSystem',
    items: [
      {
        id: 'connectors',
        to: routes.settingsConnectors,
        labelKey: 'nav.connectors',
        icon: 'connectors',
        isActive: (pathname) => pathname.startsWith(routes.settingsConnectors),
      },
      {
        id: 'settings',
        to: routes.settings,
        labelKey: 'nav.settings',
        icon: 'settings',
        isActive: (pathname) =>
          pathname.startsWith(routes.settings) && !pathname.startsWith(routes.settingsConnectors),
      },
    ],
  },
];
