import {
  FolderOpen,
  HelpCircle,
  LayoutDashboard,
  LayoutTemplate,
  ListChecks,
  LogOut,
  Plus,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const MAIN_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/documents', label: 'Documents', icon: FolderOpen },
  { to: '/requirements', label: 'Requirements', icon: ListChecks },
  { to: '/templates', label: 'Templates', icon: LayoutTemplate },
  { to: '/ai-assistant', label: 'AI Assistant', icon: Sparkles },
];

const SECONDARY_NAV = [
  { to: '/help', label: 'Help Center', icon: HelpCircle },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  mobileOpen,
  onClose,
}: {
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logoutDemo, user } = useApp();

  const handleLogout = () => {
    logoutDemo();
    onClose();
    navigate('/');
  };

  const renderItem = (item: (typeof MAIN_NAV)[number]) => {
    const Icon = item.icon;
    const active =
      location.pathname === item.to ||
      (item.to === '/documents' && location.pathname.startsWith('/documents/'));

    return (
      <Link
        key={item.to}
        to={item.to}
        onClick={onClose}
        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors whitespace-nowrap ${
          active
            ? 'bg-[#F3F2EE] font-semibold text-[#09192F] dark:bg-slate-700 dark:text-white'
            : 'font-medium text-[#5B6472] hover:bg-[#F7F7F5] hover:text-[#09192F] dark:text-slate-400 dark:hover:bg-slate-700/60 dark:hover:text-slate-100'
        }`}
      >
        <Icon
          className={`h-4 w-4 shrink-0 ${
            active
              ? item.to === '/ai-assistant'
                ? 'text-[#F59E0B]'
                : 'text-[#09192F] dark:text-amber-400'
              : 'text-[#8C93A0] dark:text-slate-400'
          }`}
        />
        <span>{item.label}</span>
      </Link>
    );
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white px-3.5 py-4 dark:bg-[#2A374C]">
      <div>
        <div className="flex items-center justify-between px-2 pb-5">
          <Link
            to="/dashboard"
            onClick={onClose}
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#09192F] dark:text-white"
          >
            <img src="/logo.svg" alt="" className="h-7 w-7 rounded-lg" />
            <span>SpecCraft</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-[#5B6472] hover:bg-[#F3F2EE] lg:hidden dark:text-slate-400 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <Link
          to="/projects/new"
          onClick={onClose}
          className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#09192F] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
        >
          <Plus className="h-4 w-4" />
          <span>New SRS</span>
        </Link>

        <nav className="space-y-1" aria-label="Workspace navigation">
          {MAIN_NAV.map(renderItem)}
        </nav>
      </div>

      <div className="space-y-1 pt-4">
        <nav className="space-y-1 pb-3" aria-label="Support and settings">
          {SECONDARY_NAV.map(renderItem)}
        </nav>

        <div className="flex items-center justify-between gap-2 border-t border-[#EBEAE6] pt-3 dark:border-slate-600/80">
          {user ? (
            <Link
              to="/settings"
              onClick={onClose}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-[#F7F7F5] dark:hover:bg-slate-700/70"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF8EB] text-xs font-bold text-[#B45309] ring-1 ring-[#F7CE8A] dark:bg-amber-900/40 dark:text-amber-300 dark:ring-amber-800/60">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="truncate text-sm font-medium text-[#09192F] dark:text-slate-100">
                {user.name}
              </span>
            </Link>
          ) : (
            <span className="px-2 text-xs text-[#8C93A0]">Workspace</span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title={user ? 'Logout' : 'Home'}
            aria-label={user ? 'Logout' : 'Home'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#8C93A0] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden w-60 shrink-0 border-r border-[#EBEAE6] lg:fixed lg:inset-y-0 lg:left-0 lg:block dark:border-slate-600/80">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#09192F]/40 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] border-r border-[#EBEAE6] shadow-xl dark:border-slate-600/80">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
