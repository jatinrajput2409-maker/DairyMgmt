import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  Crown,
  Droplets,
  Factory,
  FileSpreadsheet,
  Globe,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  // RefreshCw,
  Search,
  Settings,
  Shield,
  Sun,
  Table2,
  UserCog,
  ShieldCheck,
  UserPlus,
  Wallet,
  // Wifi,
  // WifiOff,
  X,
} from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { ROLE_LABELS, TRANSLATIONS } from '../../data/i18n';
import type { MainModuleId, NavPage, UserRoleView } from '../../types/erp';

interface SidebarModule {
  id: MainModuleId;
  icon: React.ReactNode;
  subCount?: number;
  roles: UserRoleView[];
}

const SIDEBAR_MODULES: SidebarModule[] = [
  {
    id: 'my_profile',
    icon: <UserCog className="h-4 w-4" />,
    roles: ['superadmin', 'admin', 'manager'],
  },
  {
    id: 'dashboard',
    icon: <LayoutDashboard className="h-4 w-4" />,
    roles: ['superadmin', 'admin', 'user'],
  },
  {
    id: 'company_onboard',
    icon: <Building2 className="h-4 w-4" />,
    roles: ['admin', 'superadmin'],
  },
  {
    id: 'manager_onboard',
    icon: <UserCog className="h-4 w-4" />,
    roles: ['admin', 'superadmin'],
  },
  {
    id: 'access_control',
    icon: <ShieldCheck className="h-4 w-4" />,
    roles: ['admin', 'superadmin'],
  },
  {
    id: 'farmer_onboard',
    icon: <UserPlus className="h-4 w-4" />,
    roles: ['manager', 'admin', 'superadmin'],
  },
  {
    id: 'milk_rate_sheet',
    icon: <Table2 className="h-4 w-4" />,
    roles: ['manager', 'admin', 'superadmin'],
  },
  {
    id: 'manager_collection',
    icon: <Droplets className="h-4 w-4" />,
    roles: ['manager', 'admin', 'superadmin'],
  },
  {
    id: 'farmer_history',
    icon: <History className="h-4 w-4" />,
    roles: ['manager', 'admin', 'superadmin'],
  },
  {
    id: 'farmer_khata',
    icon: <Wallet className="h-4 w-4" />,
    roles: ['manager', 'admin', 'superadmin'],
  },
  {
    id: 'manager_settings',
    icon: <Settings className="h-4 w-4" />,
    roles: ['manager', 'admin', 'superadmin'],
  },
  {
    id: 'superadmin',
    icon: <Crown className="h-4 w-4" />,
    subCount: 3,
    roles: ['superadmin', 'admin'],
  },
  {
    id: 'inventory_plant',
    icon: <Factory className="h-4 w-4" />,
    subCount: 2,
    roles: ['admin', 'user'],
  },
  // {
  //   id: 'finance_team',
  //   icon: <Wallet className="h-4 w-4" />,
  //   subCount: 2,
  //   roles: ['admin'],
  // },
  // Accounts & Staff module commented out (not deleted) for Owner / Admin
  {
    id: 'reports',
    icon: <BarChart3 className="h-4 w-4" />,
    roles: ['superadmin', 'admin', 'manager'],
  },
  // {
  //   id: 'setup',
  //   icon: <Settings className="h-4 w-4" />,
  //   subCount: 4,
  //   roles: ['superadmin', 'admin'],
  // },
];

export const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    roleView,
    setRoleView,
    authSession,
    loggedInManager,
    activeModule,
    openModule,
    setCurrentPage,
    darkMode,
    toggleDarkMode,
    language,
    setLanguage,
    selectedBranchId,
    setSelectedBranchId,
    activeCompany,
    branches,
    business,
    // isOfflineMode,
    // toggleOfflineMode,
    // offlinePendingCount,
    // syncOfflineQueue,
    notifications,
    markAllNotificationsRead,
    farmers,
    customers,
    products,
    logoutUser,
  } = useDairy();

  const t = TRANSLATIONS[language];
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((s) => !s);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const visibleModules = useMemo(
    () =>
      SIDEBAR_MODULES.filter((m) => {
        if (!m.roles.includes(roleView)) return false;
        if (roleView === 'manager' && loggedInManager) {
          if (m.id === 'farmer_onboard' && !loggedInManager.permissions.farmerOnboard) return false;
          if (m.id === 'manager_collection' && !loggedInManager.permissions.milkCollection) return false;
          if (m.id === 'milk_rate_sheet' && !loggedInManager.permissions.rateSheet) return false;
          if (m.id === 'farmer_history' && !loggedInManager.permissions.farmerHistory) return false;
        }
        return true;
      }),
    [roleView, loggedInManager]
  );

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return { pages: Object.keys(t.nav) as NavPage[], farmers: [], customers: [], products: [] };
    return {
      pages: (Object.keys(t.nav) as NavPage[]).filter((p) => t.nav[p].toLowerCase().includes(q)),
      farmers: farmers.filter((f) => f.name.toLowerCase().includes(q) || f.code.toLowerCase().includes(q)).slice(0, 4),
      customers: customers.filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)).slice(0, 4),
      products: products.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)).slice(0, 4),
    };
  }, [globalQuery, t.nav, farmers, customers, products]);

  const handleModuleClick = (id: MainModuleId) => {
    openModule(id);
    setMobileNavOpen(false);
  };

  const navigateLegacy = (page: NavPage) => {
    setCurrentPage(page);
    setMobileNavOpen(false);
    setSearchOpen(false);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-green-600 to-emerald-800 text-xs font-bold text-white shadow-xs">
            {business.logoText}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{t.appName}</p>
            <p className="truncate text-[11px] font-medium text-green-700 dark:text-emerald-400">
              {roleView === 'superadmin' ? 'Platform Admin' : business.name}
            </p>
          </div>
        </div>
        <button
          onClick={() => setMobileNavOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role Context Pill inside Sidebar */}
      <div className="px-3 pt-3">
        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
            <Shield className="h-3.5 w-3.5 text-green-700 dark:text-emerald-400" />
            {ROLE_LABELS[roleView][language]}
          </span>
          <span className="text-[10px] font-medium text-slate-400">{ROLE_LABELS[roleView].short}</span>
        </div>
      </div>

      {/* Main Modules Only */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Menu
        </p>
        {visibleModules.map((mod) => {
          const active = activeModule === mod.id;
          return (
            <button
              key={mod.id}
              onClick={() => handleModuleClick(mod.id)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all ${active
                  ? 'bg-green-700 text-white shadow-xs dark:bg-emerald-700'
                  : 'text-slate-600 hover:bg-green-50 hover:text-green-800 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-emerald-300'
                }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                {mod.icon}
                <span className="truncate">{t.modules[mod.id]}</span>
              </span>
              {mod.subCount && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                >
                  {mod.subCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 p-3 dark:border-slate-800">
        <div className="flex items-center justify-between rounded-xl bg-emerald-50/70 px-3 py-2 text-xs dark:bg-emerald-950/40">
          <span className="font-semibold text-green-900 dark:text-emerald-300">{business.plan}</span>
          <span className="rounded-full bg-green-700 px-2 py-0.5 text-[10px] font-bold text-white">Active</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-60 shrink-0 border-r border-slate-200/80 lg:block dark:border-slate-800">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileNavOpen(false)} />
          <div className="relative z-10 w-68 max-w-[85vw] shadow-2xl">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 px-3 py-2 backdrop-blur-md sm:px-4 sm:py-2.5 lg:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <button
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open menu"
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Role Workspace Switcher (Hidden when logged in as Manager) */}
              {authSession?.role === 'manager' ? (
                <div className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                  <Shield className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {loggedInManager ? `${loggedInManager.name} (${loggedInManager.code})` : ROLE_LABELS.manager[language]}
                  </span>
                </div>
              ) : (
                <div className="inline-flex max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  {(
                    [
                      'superadmin',
                      'admin',
                      'manager',
                      // 'user', // Staff role commented out (not deleted)
                    ] as UserRoleView[]
                  ).map((r) => (
                    <button
                      key={r}
                      onClick={() => setRoleView(r)}
                      className={`whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-semibold transition-all sm:px-2.5 ${roleView === r
                          ? 'bg-green-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                        }`}
                    >
                      {ROLE_LABELS[r][language]}
                    </button>
                  ))}
                </div>
              )}

              {/* Active Company Indicator */}
              <button
                type="button"
                onClick={() => {
                  if (roleView === 'admin' || roleView === 'superadmin') {
                    openModule('company_onboard', 'companies');
                  }
                }}
                title="Currently Set Active Company for ERP"
                className={`inline-flex max-w-[190px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-2.5 py-1.5 text-xs font-semibold text-green-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 ${
                  roleView === 'admin' || roleView === 'superadmin'
                    ? 'cursor-pointer hover:border-green-600'
                    : 'cursor-default'
                }`}
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-green-600" />
                <span className="truncate">{activeCompany.name}</span>
              </button>

              {/* Branch Selector */}
              {roleView !== 'superadmin' && roleView !== 'admin' && (
                <div className="flex max-w-[165px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 sm:max-w-none dark:border-slate-700 dark:bg-slate-800">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-green-700 dark:text-emerald-400" />
                  <select
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    className="min-w-0 truncate bg-transparent text-xs font-semibold text-slate-700 outline-none dark:text-slate-200"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id} className="dark:bg-slate-900">
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Search */}
              {roleView !== 'manager' && roleView !== 'admin' && (
                <button
                  onClick={() => setSearchOpen(true)}
                  className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 hover:border-green-500 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>{t.searchPlaceholder}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {/* Add Milk, New Bill and WiFi toggle commented out (not deleted) */}
              {/*
              {roleView !== 'superadmin' && roleView !== 'manager' && (
                <>
                  <button
                    onClick={() => openModule('procurement', 'collection')}
                    className="hidden items-center gap-1 rounded-xl bg-green-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-green-800 xl:inline-flex"
                  >
                    {t.quickCollection}
                  </button>
                  <button
                    onClick={() => openModule('sales', 'pos')}
                    className="hidden items-center gap-1 rounded-xl border border-green-700 bg-green-50 px-2.5 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-100 xl:inline-flex dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  >
                    {t.posBilling}
                  </button>
                </>
              )}
              */}

              {/* Offline Sync commented out (not deleted) */}
              {/*
              <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  onClick={toggleOfflineMode}
                  title="Offline Mode Toggle"
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${isOfflineMode
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                >
                  {isOfflineMode ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
                </button>
                {offlinePendingCount > 0 && (
                  <button
                    onClick={syncOfflineQueue}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2 py-1 text-[11px] font-bold text-white"
                  >
                    <RefreshCw className="h-3 w-3" />
                    {offlinePendingCount}
                  </button>
                )}
              </div>
              */}

              {/* Language */}
              <button
                onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Globe className="h-3.5 w-3.5 text-green-700 dark:text-emerald-400" />
                {language === 'en' ? 'EN' : 'हिं'}
              </button>

              {/* Theme */}
              <button
                onClick={toggleDarkMode}
                className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-xs rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl sm:w-72 dark:border-slate-700 dark:bg-slate-900">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold">Alerts</span>
                      <button
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-semibold text-green-700 hover:underline dark:text-emerald-400"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            setNotifOpen(false);
                            navigateLegacy(n.targetPage);
                          }}
                          className={`w-full rounded-xl border p-2 text-left text-xs ${n.read
                              ? 'border-slate-100 dark:border-slate-800'
                              : 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/30'
                            }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="text-[11px] text-slate-500">{n.time}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={logoutUser}
                title="Login / Auth View"
                className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-rose-950/40"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className={`flex-1 p-3 sm:p-4 lg:p-6 ${roleView === 'manager' ? 'pb-20 lg:pb-6' : ''}`}>
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>

        {/* Mobile Bottom Navigation for Manager */}
        {roleView === 'manager' && (
          <nav className="no-print fixed bottom-0 left-0 right-0 z-30 flex overflow-x-auto border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
            {visibleModules.map((mod) => {
              const active = activeModule === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleModuleClick(mod.id)}
                  className={`flex min-w-[76px] flex-1 flex-col items-center justify-center gap-1 px-1.5 py-2 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'text-green-700 dark:text-emerald-400'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <span
                    className={`rounded-xl px-3 py-1 ${
                      active ? 'bg-green-100 dark:bg-emerald-950/60' : ''
                    }`}
                  >
                    {mod.icon}
                  </span>
                  <span className="truncate max-w-[95%]">{t.modules[mod.id]}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Global Search Modal */}
      {searchOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-start justify-center bg-slate-950/55 pt-20 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                type="text"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Jump to section, farmer, customer, product..."
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button onClick={() => setSearchOpen(false)} className="text-xs text-slate-400">
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-3 space-y-3">
              {searchResults.pages.length > 0 && (
                <div className="grid grid-cols-2 gap-1">
                  {searchResults.pages.slice(0, 6).map((p) => (
                    <button
                      key={p}
                      onClick={() => navigateLegacy(p)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium hover:bg-green-50 dark:hover:bg-slate-800"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-green-600" />
                      {t.nav[p]}
                    </button>
                  ))}
                </div>
              )}
              {searchResults.farmers.map((f) => (
                <button
                  key={f.id}
                  onClick={() => navigateLegacy('farmers')}
                  className="flex w-full justify-between rounded-lg px-2.5 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="font-medium">{f.name}</span>
                  <span className="text-slate-400">{f.code}</span>
                </button>
              ))}
              {searchResults.customers.map((c) => (
                <button
                  key={c.id}
                  onClick={() => navigateLegacy('customers')}
                  className="flex w-full justify-between rounded-lg px-2.5 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="font-medium">{c.name}</span>
                  <span className="text-slate-400">{c.code}</span>
                </button>
              ))}
              {searchResults.products.map((p) => (
                <button
                  key={p.id}
                  onClick={() => navigateLegacy('inventory')}
                  className="flex w-full justify-between rounded-lg px-2.5 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="font-medium">{p.name}</span>
                  <span className="text-emerald-600 font-semibold">₹{p.sellingPrice}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
