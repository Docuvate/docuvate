// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router-dom';

import { extensionNavItems, extensionPathActive } from '../../extensions';
import { SIDEBAR_GROUPS } from '../../lib/appNav';
import { routes } from '../../lib/routes';
import { FoldersSidebar } from './FoldersSidebar';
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
        <nav className="sidebar-nav" aria-label={t('nav.main')}>
          <SidebarNav collapsed={collapsed} />
        </nav>
        <div className="sidebar-footer">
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
        <nav className="sidebar-nav">
          <SidebarNav collapsed={false} onNavigate={onClose} />
        </nav>
      </aside>
    </div>
  );
}
