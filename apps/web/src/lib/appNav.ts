// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { routes } from './routes';

export type SidebarIconName =
  | 'home'
  | 'inbox'
  | 'documents'
  | 'review'
  | 'duplicates'
  | 'folders'
  | 'labels'
  | 'fields'
  | 'views'
  | 'connectors'
  | 'settings';

export interface SidebarItem {
  id: string;
  to: string;
  labelKey: string;
  icon: SidebarIconName;
  /** Whether the current location belongs to this entry. */
  isActive: (pathname: string, search: string) => boolean;
}

export interface SidebarGroup {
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
        labelKey: 'nav.home',
        icon: 'home',
        isActive: (pathname) => pathname === routes.home,
      },
      {
        id: 'inbox',
        to: routes.inbox,
        labelKey: 'nav.inbox',
        icon: 'inbox',
        isActive: (pathname) => pathname === routes.inbox,
      },
      {
        id: 'documents',
        to: routes.documents,
        labelKey: 'nav.documents',
        icon: 'documents',
        isActive: (pathname) =>
          pathname === routes.documents ||
          (pathname.startsWith(`${routes.documents}/`) &&
            pathname !== routes.duplicates &&
            pathname !== routes.savedViews),
      },
      {
        id: 'review',
        to: routes.reviewQueue,
        labelKey: 'nav.review',
        icon: 'review',
        isActive: (pathname) => pathname === routes.reviewQueue,
      },
      {
        id: 'duplicates',
        to: routes.duplicates,
        labelKey: 'nav.duplicates',
        icon: 'duplicates',
        isActive: (pathname) => pathname === routes.duplicates,
      },
      {
        id: 'folders',
        to: routes.filesystem,
        labelKey: 'nav.folders',
        icon: 'folders',
        isActive: (pathname) => pathname.startsWith(routes.filesystem),
      },
    ],
  },
  {
    id: 'knowledge',
    labelKey: 'nav.groupKnowledge',
    items: [
      {
        id: 'labels',
        to: routes.structureLabels,
        labelKey: 'nav.labels',
        icon: 'labels',
        isActive: (pathname) => pathname.startsWith(routes.structureLabels),
      },
      {
        id: 'fields',
        to: routes.structureRecognizedFields,
        labelKey: 'nav.recognizedFields',
        icon: 'fields',
        isActive: (pathname) => pathname.startsWith(routes.structureRecognizedFields),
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
