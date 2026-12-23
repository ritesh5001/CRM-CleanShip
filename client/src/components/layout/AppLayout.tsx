import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Phone,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  MoreHorizontal,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth';
import { useUiStore } from '@/store/ui';
import { useWorkspaceStore } from '@/store/workspace';
import { useCallProvider } from '@/features/calls/useCallProvider';
import { useCallStore } from '@/store/call';
import { CallBar } from '@/features/calls/CallBar';
import { CallDispositionModal } from '@/features/calls/CallDispositionModal';
import { Sheet } from '@/components/ui/Sheet';
import { tabNav, visibleNav } from './nav';
import { NavCustomizer } from './NavCustomizer';
import { NotificationBell } from './NotificationBell';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

export function AppLayout() {
  const { user, logout } = useAuthStore();
  const callingEnabled = useCallProvider().ready;
  const initDevice = useCallStore((s) => s.initDevice);

  // Warm up the Twilio softphone once we know calling is configured (no mic
  // prompt yet — that only happens on the first actual call).
  useEffect(() => {
    if (callingEnabled) void initDevice();
  }, [callingEnabled, initDevice]);

  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const navigate = useNavigate();
  const location = useLocation();
  const clearWorkspace = useWorkspaceStore((s) => s.setActiveWorkspace);

  // The menu is per-user: pages they've switched off are gone from the sidebar
  // and the More sheet, and they choose which routes get a phone tab.
  const navHidden = useUiStore((s) => s.navHidden);
  const navTabs = useUiStore((s) => s.navTabs);
  const items = user ? visibleNav(user.role, navHidden[user.role]) : [];
  const tabs = user ? tabNav(user.role, navHidden[user.role], navTabs[user.role]) : [];

  const [moreOpen, setMoreOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  // A tab-bar destination shouldn't leave the sheet hanging over the new page.
  useEffect(() => setMoreOpen(false), [location.pathname]);
  // Anything not on the tab bar is only reachable through More — highlight the
  // More button itself so the user still knows where they are.
  const moreIsActive = !tabs.some(
    (t) => location.pathname === t.to || (t.to !== '/' && location.pathname.startsWith(t.to)),
  );

  function handleLogout() {
    logout();
    clearWorkspace(null);
    navigate('/login');
  }

  return (
    <div className="flex h-full md:gap-3 md:p-3">
      {/* Desktop sidebar: a floating glass panel. */}
      <aside
        className={`glass-float hidden shrink-0 flex-col overflow-hidden rounded-3xl transition-[width] duration-200 md:flex ${
          collapsed ? 'w-[4.5rem]' : 'w-60'
        }`}
      >
        <div className={`flex items-center pb-3 pt-4 ${collapsed ? 'justify-center px-2' : 'gap-2.5 px-4'}`}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-pill">
            <Phone size={18} />
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <p className="truncate font-semibold tracking-tight text-slate-900 dark:text-white">
                CleanShip
              </p>
              <p className="truncate text-[11px] font-medium text-slate-400 dark:text-slate-500">
                Telecaller CRM
              </p>
            </div>
          )}
        </div>
        <nav className="no-scrollbar flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center rounded-full py-2.5 text-sm font-medium transition-all ${
                  collapsed ? 'justify-center px-0' : 'gap-3 px-3.5'
                } ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-pill dark:bg-white/15 dark:text-white dark:shadow-none'
                    : 'text-slate-500 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'
                }`
              }
            >
              <item.icon size={18} />
              {!collapsed && item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mx-3 border-t border-slate-200 dark:border-slate-700" />
        <div className="space-y-0.5 px-3 py-2">
          <button
            onClick={() => setCustomizeOpen(true)}
            title="Customize menu"
            className={`flex w-full items-center rounded-full py-2 text-sm font-medium text-slate-400 hover:bg-slate-900/5 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/5 dark:hover:text-slate-200 ${
              collapsed ? 'justify-center' : 'gap-3 px-3.5'
            }`}
          >
            <SlidersHorizontal size={18} />
            {!collapsed && 'Customize'}
          </button>
          <button
            onClick={toggleSidebar}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`flex w-full items-center rounded-full py-2 text-sm font-medium text-slate-400 hover:bg-slate-900/5 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-white/5 dark:hover:text-slate-200 ${
              collapsed ? 'justify-center' : 'gap-3 px-3.5'
            }`}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            {!collapsed && 'Collapse'}
          </button>
          <button
            onClick={handleLogout}
            title={collapsed ? 'Log out' : undefined}
            className={`flex w-full items-center rounded-full py-2 text-sm font-medium text-slate-500 hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 ${
              collapsed ? 'justify-center' : 'gap-3 px-3.5'
            }`}
          >
            <LogOut size={18} /> {!collapsed && 'Log out'}
          </button>
        </div>
      </aside>

      {/* Main area. min-w-0 so a wide table scrolls inside its own container
          instead of stretching the whole layout sideways. */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden md:gap-3">
        <header className="glass-float relative z-30 flex shrink-0 items-center justify-between gap-2 rounded-none border-x-0 border-t-0 px-3 py-2.5 sm:px-4 md:rounded-full md:border md:py-2 md:pl-3 md:pr-2">
          <WorkspaceSwitcher />
          <div className="flex items-center gap-1 sm:gap-3">
            {/* On a phone the theme switch lives in the More sheet — the header
                only has room for what's needed while working. */}
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle dark mode"
              className="hidden h-9 w-9 items-center justify-center rounded-full bg-white/70 text-slate-500 shadow-pill transition-colors hover:text-slate-900 dark:bg-white/10 dark:text-slate-300 dark:shadow-none dark:hover:text-white md:flex"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <NotificationBell />
            <div className="flex items-center gap-2.5 rounded-full sm:bg-white/70 sm:py-1 sm:pl-1 sm:pr-4 sm:shadow-pill dark:sm:bg-white/10 dark:sm:shadow-none">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-300 via-pink-300 to-amber-200 text-sm font-semibold text-slate-900">
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <div className="hidden min-w-0 leading-tight sm:block">
                <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                  {user?.name}
                </p>
                <p className="truncate text-[11px] text-slate-400 dark:text-slate-500">{user?.email}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="overscroll-none-y pb-navbar min-w-0 flex-1 overflow-y-auto p-3 sm:p-4 md:px-1 md:pb-4 md:pt-1">
          <Outlet />
        </main>

        {/* Mobile tab bar: four destinations + More. */}
        <nav className="glass-float fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom,0px)+0.625rem)] z-20 flex h-14 items-stretch gap-1 rounded-full p-1.5 md:hidden">
          {tabs.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-medium transition-colors ${
                  isActive ? 'bg-brand-600 text-white shadow-pill' : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <item.icon size={18} />
              <span className="max-w-full truncate px-0.5">{item.shortLabel ?? item.label}</span>
            </NavLink>
          ))}
          <button
            onClick={() => setMoreOpen(true)}
            aria-label="More"
            aria-expanded={moreOpen}
            className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-medium transition-colors ${
              moreIsActive ? 'bg-brand-600 text-white shadow-pill' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <MoreHorizontal size={18} />
            More
          </button>
        </nav>
      </div>

      {/* The full nav, plus the account actions the header drops on a phone. */}
      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Menu">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMoreOpen(false)}
              className={({ isActive }) =>
                `flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl p-2 text-center text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-pill'
                    : 'glass text-slate-600 dark:text-slate-300'
                }`
              }
            >
              <item.icon size={20} />
              <span className="leading-tight">{item.label}</span>
            </NavLink>
          ))}
        </div>

        <div className="mt-4 space-y-1 border-t border-slate-200 pt-3 dark:border-slate-700">
          <div className="px-1 pb-2">
            <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{user?.name}</p>
            <p className="truncate text-xs text-slate-400 dark:text-slate-500">{user?.email}</p>
          </div>
          <button
            onClick={() => {
              setMoreOpen(false);
              setCustomizeOpen(true);
            }}
            className="tap flex w-full items-center gap-3 rounded-full px-3.5 py-3 text-left text-sm font-medium text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/5"
          >
            <SlidersHorizontal size={18} /> Customize menu
          </button>
          <button
            onClick={toggleTheme}
            className="tap flex w-full items-center gap-3 rounded-full px-3.5 py-3 text-left text-sm font-medium text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/5"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <button
            onClick={handleLogout}
            className="tap flex w-full items-center gap-3 rounded-full px-3.5 py-3 text-left text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
          >
            <LogOut size={18} /> Log out
          </button>
        </div>
      </Sheet>

      {user && (
        <NavCustomizer role={user.role} open={customizeOpen} onClose={() => setCustomizeOpen(false)} />
      )}

      {/* Global softphone UI (no-op until a call is placed). */}
      <CallBar />
      <CallDispositionModal />
    </div>
  );
}
