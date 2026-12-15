// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { Menu } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { writeAdvancedFeaturesEnabled } from '../lib/advancedFeatures';
import { getUserSettings } from '../lib/api';
import { authClient, authSessionUserId } from '../lib/auth-client';
import { markAuthenticatedSessionHint } from '../lib/authSessionHint';
import { ensureRemoteConfigLoaded } from '../lib/remoteConfig';
import { routes } from '../lib/routes';
import { applyUserSettingsUiPreferences } from '../lib/syncUserUiPreferences';
import { useNarrowTopbar } from '../lib/useNarrowTopbar';
import { useSidebarCollapsed } from '../lib/useSidebarCollapsed';
import { ConnectionStatusBanners } from './errors/ConnectionStatusBanners';
import { ActivityMenu } from './layout/ActivityMenu';
import {
  AppRibbonContextSlotContext,
  AppRibbonSlotContext,
  AppRibbonTabsSlotContext,
  AppRibbonTitleSlotContext,
} from './layout/appRibbonContext';
import { AppSidebar, DockedSidebar } from './layout/AppSidebar';
import { ImportDrawer } from './layout/ImportDrawer';
import { ImportDrawerContext } from './layout/importDrawerContext';
import { UserAccountMenu } from './layout/UserAccountMenu';
import { SaveBarLayoutSync } from './save/SaveBarLayoutSync';
import { ToastGlobalBridge, ToastProvider } from './save/ToastProvider';
import { GlobalSearch } from './search/GlobalSearch';
import { Logo } from './ui/Logo';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [ribbonSlot, setRibbonSlot] = useState<HTMLDivElement | null>(null);
  const [ribbonContextSlot, setRibbonContextSlot] = useState<HTMLDivElement | null>(null);
  const [ribbonTabsSlot, setRibbonTabsSlot] = useState<HTMLDivElement | null>(null);
  const [ribbonTitleSlot, setRibbonTitleSlot] = useState<HTMLDivElement | null>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const closeMobileNav = () => {
    setMobileNavOpen(false);
    menuTriggerRef.current?.focus();
  };
  const narrowTopbar = useNarrowTopbar();
  const [sidebarCollapsed, toggleSidebarCollapsed] = useSidebarCollapsed();
  const [importOpen, setImportOpen] = useState(false);
  const importDrawer = useMemo(
    () => ({
      open: () => {
        setImportOpen(true);
      },
    }),
    []
  );
  const { data: session } = authClient.useSession();

  useEffect(() => {
    if (session?.session) {
      markAuthenticatedSessionHint();
    }
  }, [session?.session]);

  useEffect(() => {
    const userId = authSessionUserId(session);
    if (!userId) {
      return;
    }
    void ensureRemoteConfigLoaded();
  }, [session]);

  useEffect(() => {
    const userId = authSessionUserId(session);
    if (!userId) {
      return;
    }
    void getUserSettings()
      .then((settings) => {
        writeAdvancedFeaturesEnabled(settings.advancedFeaturesEnabled === true);
        applyUserSettingsUiPreferences(settings);
      })
      .catch(() => {
        /* keep local cache */
      });
  }, [session]);

  useEffect(() => {
    if (!narrowTopbar) {
      setMobileNavOpen(false);
    }
  }, [narrowTopbar]);

  useEffect(() => {
    if (!mobileNavOpen) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileNavOpen(false);
        menuTriggerRef.current?.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileNavOpen]);

  return (
    <ToastProvider>
      <ImportDrawerContext.Provider value={importDrawer}>
        <ToastGlobalBridge />
        <SaveBarLayoutSync />
        <AppRibbonTitleSlotContext.Provider value={ribbonTitleSlot}>
          <AppRibbonTabsSlotContext.Provider value={ribbonTabsSlot}>
            <AppRibbonSlotContext.Provider value={ribbonSlot}>
              <AppRibbonContextSlotContext.Provider value={ribbonContextSlot}>
                <div
                  className={`app-shell${mobileNavOpen ? ' app-shell-mobile-nav-open' : ''}${narrowTopbar ? '' : ' app-shell--docked'}`}
                >
                  <a className="skip-link" href="#app-main-content">
                    {t('shell.skipToMain')}
                  </a>
                  {narrowTopbar ? null : (
                    <DockedSidebar
                      collapsed={sidebarCollapsed}
                      onToggleCollapsed={toggleSidebarCollapsed}
                    />
                  )}
                  <div className="app-column">
                    <div className="app-header">
                      <header className="app-topbar">
                        <div className="topbar-brand">
                          {narrowTopbar ? (
                            <button
                              ref={menuTriggerRef}
                              type="button"
                              className="topbar-icon-btn topbar-menu-trigger"
                              aria-expanded={mobileNavOpen}
                              aria-label={t('nav.main')}
                              onClick={() => {
                                setMobileNavOpen((open) => !open);
                              }}
                            >
                              <Menu size={20} strokeWidth={2} aria-hidden />
                            </button>
                          ) : null}
                          {narrowTopbar ? (
                            <Link to={routes.home} className="topbar-brand-link">
                              <Logo type="full" />
                            </Link>
                          ) : null}
                        </div>
                        {narrowTopbar ? (
                          <div className="topbar-search-slot">
                            <GlobalSearch narrowTopbar />
                          </div>
                        ) : (
                          <div className="global-search-desktop-host">
                            <GlobalSearch narrowTopbar={false} />
                          </div>
                        )}
                        <div className="topbar-user">
                          <ActivityMenu />
                          <UserAccountMenu />
                        </div>
                      </header>
                      <div className="app-ribbon" data-testid="app-ribbon">
                        <div
                          className="app-ribbon-title"
                          ref={setRibbonTitleSlot}
                          data-testid="app-ribbon-title"
                        />
                        <div
                          className="app-ribbon-tabs"
                          ref={setRibbonTabsSlot}
                          data-testid="app-ribbon-tabs"
                        />
                        <div className="app-ribbon-band">
                          <div
                            className="app-ribbon-context"
                            ref={setRibbonContextSlot}
                            data-testid="app-ribbon-context"
                          />
                          <div className="app-ribbon-actions" ref={setRibbonSlot} />
                        </div>
                      </div>
                    </div>
                    {mobileNavOpen ? (
                      <button
                        type="button"
                        className="app-sidebar-backdrop"
                        aria-label={t('common.close')}
                        onClick={closeMobileNav}
                      />
                    ) : null}
                    <div className="app-body">
                      {narrowTopbar ? (
                        <AppSidebar open={mobileNavOpen} onClose={closeMobileNav} />
                      ) : null}
                      <main id="app-main-content" className="app-main" tabIndex={-1}>
                        <ConnectionStatusBanners />
                        {children}
                      </main>
                    </div>
                  </div>
                </div>
              </AppRibbonContextSlotContext.Provider>
            </AppRibbonSlotContext.Provider>
          </AppRibbonTabsSlotContext.Provider>
        </AppRibbonTitleSlotContext.Provider>
        <ImportDrawer
          open={importOpen}
          onClose={() => {
            setImportOpen(false);
          }}
        />
      </ImportDrawerContext.Provider>
    </ToastProvider>
  );
}
