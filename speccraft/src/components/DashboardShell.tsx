import { Bell, HelpCircle, Home, Menu, Plus, Search, Settings as SettingsIcon, User } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatRelativeTime } from '../utils/formatDate';
import { Sidebar } from './Sidebar';
import { ThemeToggle } from './ThemeToggle';

interface DashboardShellProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  hideHeader?: boolean;
  children: React.ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  actions,
  hideHeader = false,
  children,
}: DashboardShellProps) {
  const { activities, documents, user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/documents?q=${encodeURIComponent(q)}` : '/documents');
  };

  const recentAlerts = activities.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#09192F] dark:bg-[#1E293B] dark:text-slate-100">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex min-h-screen flex-col lg:pl-60">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#EBEAE6] bg-white/95 px-4 backdrop-blur-sm sm:px-6 dark:border-slate-600/80 dark:bg-[#2A374C]/95">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EBEAE6] bg-white text-[#09192F] hover:bg-[#F3F2EE] lg:hidden dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
            >
              <Menu className="h-4 w-4" />
            </button>

            <form onSubmit={handleSearch} className="relative hidden w-full max-w-xs sm:block">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8C93A0]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents..."
                aria-label="Search documents"
                className="h-8.5 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] pr-3.5 pl-9 text-xs text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/35 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700/80 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-slate-700"
              />
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/projects/new"
              aria-label="Create new SRS"
              className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-[#09192F] text-white transition-colors hover:bg-[#132C4E] lg:hidden dark:bg-amber-500 dark:text-[#09192F]"
            >
              <Plus className="h-4 w-4" />
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                }}
                aria-label="Recent activity"
                className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-xl text-[#5B6472] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <Bell className="h-4 w-4" />
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#EBEAE6] bg-white p-3 shadow-[0_12px_32px_rgba(9,25,47,0.08)] dark:border-slate-500/75 dark:bg-[#2A374C]">
                  <div className="flex items-center justify-between border-b border-[#EBEAE6] pb-2 dark:border-slate-600/80">
                    <span className="text-xs font-semibold text-[#09192F] dark:text-slate-100">Updates</span>
                    <span className="font-mono text-[11px] text-[#5B6472] tabular-nums dark:text-slate-400">
                      {documents.length} docs
                    </span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {recentAlerts.length === 0 ? (
                      <p className="py-3 text-center text-xs text-[#5B6472] dark:text-slate-400">No updates yet.</p>
                    ) : (
                      recentAlerts.map((act) => (
                        <div key={act.id} className="rounded-xl px-2.5 py-2 hover:bg-[#F7F7F5] dark:hover:bg-slate-700">
                          <p className="text-xs font-medium text-[#09192F] dark:text-slate-200">{act.title}</p>
                          <p className="mt-0.5 text-[11px] text-[#5B6472] dark:text-slate-400">
                            {formatRelativeTime(act.timestamp)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle />

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                }}
                aria-label="Account menu"
                className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[#09192F] text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-amber-500 dark:text-[#09192F]"
              >
                {(user?.name || 'U').slice(0, 1).toUpperCase()}
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#EBEAE6] bg-white p-1.5 shadow-[0_12px_32px_rgba(9,25,47,0.08)] dark:border-slate-500/75 dark:bg-[#2A374C]">
                  <div className="flex items-center gap-2.5 border-b border-[#EBEAE6] px-3 py-2.5 dark:border-slate-600/80">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#09192F] text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]">
                      {(user?.name || 'U').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#09192F] dark:text-white">
                        {user?.name || 'Account'}
                      </p>
                      {(user?.email || user?.role) && (
                        <p className="truncate text-[11px] text-[#5B6472] dark:text-slate-400">
                          {user.email || user.role}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    <Link
                      to="/settings#profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#F7F7F5] hover:text-[#09192F] dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <User className="h-3.5 w-3.5 opacity-75" />
                      <span>Profile</span>
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#F7F7F5] hover:text-[#09192F] dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <SettingsIcon className="h-3.5 w-3.5 opacity-75" />
                      <span>Settings</span>
                    </Link>
                    <Link
                      to="/help"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#F7F7F5] hover:text-[#09192F] dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <HelpCircle className="h-3.5 w-3.5 opacity-75" />
                      <span>Help Center</span>
                    </Link>
                    <Link
                      to="/"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#4B5563] hover:bg-[#F7F7F5] hover:text-[#09192F] dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Home className="h-3.5 w-3.5 opacity-75" />
                      <span>Home</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-7 sm:px-8 lg:py-9">
          {!hideHeader && (title || actions) && (
            <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              {title && (
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[#09192F] sm:text-[26px] dark:text-slate-50">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="mt-1 text-base font-medium text-[#8C93A0] dark:text-slate-400">
                      {subtitle}
                    </p>
                  )}
                </div>
              )}
              {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
            </div>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
