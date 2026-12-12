// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Moon, PanelLeftClose, PanelLeftOpen, Sun, Upload, X } from 'lucide-react';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router-dom';

import { extensionNavItems, extensionPathActive } from '../../extensions';
import { SIDEBAR_GROUPS } from '../../lib/appNav';
import {
  getThemePreferenceSnapshot,
  readResolvedTheme,
  subscribeThemeStore,
} from '../../lib/docuvateTheme';
import { useInboxTasks } from '../../lib/inbox/useInboxTasks';
import { persistUserUiPreference } from '../../lib/persistUserUiPreference';
import { routes } from '../../lib/routes';
import { Logo } from '../ui/Logo';
import { FoldersSidebar } from './FoldersSidebar';
import { useImportDrawer } from './importDrawerContext';
import { SavedViewsSidebar } from './SavedViewsSidebar';
import { SidebarIcon } from './SidebarIcon';

function sidebarLinkClass(isActive: boolean) {
  return `sidebar-link${isActive ? ' active' : ''}`;
}

interface SidebarNavProps {
  collapsed: boolean;
  onNavigate?: () => void;
}

/** Grouped entries shared by the docked sidebar and the drawer on narrow screens. */
function SidebarNav({ collapsed, onNavigate }: SidebarNavProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const { counts, tasks } = useInboxTasks();
  const openCounts = { inbox: tasks.length, review: counts.values, duplicates: counts.duplicate };
  return (
    <>
      {SIDEBAR_GROUPS.map((group) => (
        <div key={group.id} className="sidebar-group" role="group" aria-label={t(group.labelKey)}>
          <span className="sidebar-group-label">{t(group.labelKey)}</span>
          {group.items.map((item) => {
            const active = item.isActive(location.pathname, location.search);
            return (
              <div key={item.id} className="sidebar-item">
                <NavLink
                  to={item.to}
                  className={sidebarLinkClass(active)}
                  aria-current={active ? 'page' : undefined}
                  title={collapsed ? t(item.labelKey) : undefined}
                  onClick={onNavigate}
                >
                  <span className="sidebar-link-icon" aria-hidden>
                    <SidebarIcon name={item.icon} />
                  </span>
                  <span className="sidebar-link-label">{t(item.labelKey)}</span>
                  {item.count && openCounts[item.count] > 0 ? (
                    <span
                      className="sidebar-link-count"
                      aria-label={t('nav.openCount', { count: openCounts[item.count] })}
                    >
                      {openCounts[item.count]}
                    </span>
                  ) : null}
                </NavLink>
                {item.id === 'documents' && !collapsed ? (
                  <>
                    <SavedViewsSidebar />
                    {/* The folder view shows the full tree with folder management itself. */}
                    {location.pathname.startsWith(routes.filesystem) ? null : <FoldersSidebar />}
                  </>
                ) : null}
              </div>
            );
          })}
          {group.id === 'workspace'
            ? extensionNavItems.map((item) => {
                const active = extensionPathActive(item.to, location.pathname);
                const Icon = item.icon;
                return (
                  <div key={item.to} className="sidebar-item">
                    <NavLink
                      to={item.to}
                      className={sidebarLinkClass(active)}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? t(item.labelKey) : undefined}
                      onClick={onNavigate}
                    >
                      <span className="sidebar-link-icon" aria-hidden>
                        <Icon size={18} strokeWidth={1.75} />
                      </span>
                      <span className="sidebar-link-label">{t(item.labelKey)}</span>
                    </NavLink>
                  </div>
                );
              })
            : null}
        </div>
      ))}
    </>
  );
}

function SidebarImportButton({ collapsed, onOpen }: { collapsed: boolean; onOpen?: () => void }) {
  const { t } = useTranslation();
  const importDrawer = useImportDrawer();
  return (
    <div className="sidebar-import">
      <button
        type="button"
        className="btn btn-primary sidebar-import-btn"
        title={collapsed ? t('nav.import') : undefined}
        aria-label={collapsed ? t('nav.import') : undefined}
        onClick={() => {
          onOpen?.();
          importDrawer.open();
        }}
      >
        <Upload size={16} strokeWidth={2} aria-hidden />
        <span className="sidebar-link-label">{t('nav.import')}</span>
      </button>
    </div>
  );
}

/** Light/dark in one click; the full choice (incl. system) stays in the account settings. */
function SidebarThemeToggle() {
  const { t } = useTranslation();
  const resolved = useSyncExternalStore(subscribeThemeStore, readResolvedTheme);
  const next = resolved === 'dark' ? 'light' : 'dark';
  const label = next === 'dark' ? t('nav.themeDark') : t('nav.themeLight');
  return (
    <button
      type="button"
      className="sidebar-link sidebar-theme-toggle"
      aria-label={label}
      title={label}
      onClick={() => {
        void persistUserUiPreference({
          kind: 'theme',
          next,
          previous: getThemePreferenceSnapshot(),
        });
      }}
    >
      <span className="sidebar-link-icon" aria-hidden>
        {next === 'dark' ? (
          <Moon size={18} strokeWidth={1.75} />
        ) : (
          <Sun size={18} strokeWidth={1.75} />
        )}
      </span>
    </button>
  );
}

interface DockedSidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

/** Permanent navigation on wide screens: groups with labels, or an icon rail when collapsed. */
export function DockedSidebar({ collapsed, onToggleCollapsed }: DockedSidebarProps) {
  const { t } = useTranslation();
  const toggleLabel = collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar');
  return (
    <div
      className="app-sidebar-rail app-sidebar-rail--docked"
      data-collapsed={collapsed ? 'true' : 'false'}
    >
      <aside className="app-sidebar app-sidebar--docked">
        <div className="sidebar-head">
          <Link to={routes.home} className="sidebar-brand" aria-label={t('nav.overview')}>
            <Logo type={collapsed ? 'mark' : 'full'} />
          </Link>
        </div>
        <SidebarImportButton collapsed={collapsed} />
        <nav className="sidebar-nav" aria-label={t('nav.main')}>
          <SidebarNav collapsed={collapsed} />
        </nav>
        <div className="sidebar-footer">
          <SidebarThemeToggle />
          <button
            type="button"
            className="sidebar-link sidebar-collapse-toggle"
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            title={collapsed ? toggleLabel : undefined}
            onClick={onToggleCollapsed}
          >
            <span className="sidebar-link-icon" aria-hidden>
              {collapsed ? (
                <PanelLeftOpen size={18} strokeWidth={1.75} />
              ) : (
                <PanelLeftClose size={18} strokeWidth={1.75} />
              )}
            </span>
            <span className="sidebar-link-label">{t('nav.collapseSidebar')}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}

interface AppSidebarProps {
  open: boolean;
  onClose: () => void;
}

/** Navigation drawer for narrow screens (same entries as the docked sidebar). */
export function AppSidebar({ open, onClose }: AppSidebarProps) {
  const { t } = useTranslation();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  return (
    <div className="app-sidebar-rail" data-open={open ? 'true' : 'false'}>
      <aside className="app-sidebar" aria-label={t('nav.main')} hidden={!open}>
        <div className="sidebar-drawer-header">
          <span className="sidebar-drawer-title">{t('nav.main')}</span>
          <button
            ref={closeRef}
            type="button"
            className="sidebar-drawer-close"
            aria-label={t('common.close')}
            onClick={onClose}
          >
            <X size={20} strokeWidth={2} aria-hidden />
          </button>
        </div>
        <SidebarImportButton collapsed={false} onOpen={onClose} />
        <nav className="sidebar-nav">
          <SidebarNav collapsed={false} onNavigate={onClose} />
        </nav>
      </aside>
    </div>
  );
}
