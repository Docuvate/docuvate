// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  Bookmark,
  ClipboardCheck,
  Copy,
  FileText,
  Folder,
  Inbox,
  LayoutDashboard,
  ListChecks,
  Plug,
  Settings,
  Tags,
} from 'lucide-react';

import type { SidebarIconName } from '../../lib/appNav';

const ICONS = {
  home: LayoutDashboard,
  inbox: Inbox,
  documents: FileText,
  review: ClipboardCheck,
  duplicates: Copy,
  folders: Folder,
  labels: Tags,
  fields: ListChecks,
  views: Bookmark,
  connectors: Plug,
  settings: Settings,
} as const;

export function SidebarIcon({ name, size = 18 }: { name: SidebarIconName; size?: number }) {
  const Icon = ICONS[name];
  return <Icon size={size} strokeWidth={1.75} aria-hidden />;
}
