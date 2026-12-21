import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function Navbar() {
  const { user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';

  const sectionHref = (hash: string) => (isHome ? hash : `/${hash}`);

  return (
    <header className="sticky top-0 z-40 border-b border-[#EBEAE6] bg-white/95 backdrop-blur-sm dark:border-slate-600/80 dark:bg-[#2A374C]/95">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
        {/* Left: Logo mark + wordmark matching reference placement */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#09192F] whitespace-nowrap transition-opacity hover:opacity-80 dark:text-white"
        >
          <img src="/logo.svg" alt="" className="h-7 w-7 rounded-lg" />
          <span>SpecCraft</span>
        </Link>

        {/* Right: Navigation links grouped right beside the primary Login pill button */}
        <div className="flex shrink-0 items-center gap-6">
          <nav className="hidden items-center gap-6 text-sm font-medium text-[#5A6270] md:flex dark:text-slate-300">
            <Link to="/" className="shrink-0 whitespace-nowrap transition-colors hover:text-[#09192F] dark:hover:text-white">
              Home
            </Link>
            <a href={sectionHref('#features')} className="shrink-0 whitespace-nowrap transition-colors hover:text-[#09192F] dark:hover:text-white">
              Features
            </a>
            <a href={sectionHref('#how-it-works')} className="shrink-0 whitespace-nowrap transition-colors hover:text-[#09192F] dark:hover:text-white">
              How It Works
            </a>
            <a href={sectionHref('#about')} className="shrink-0 whitespace-nowrap transition-colors hover:text-[#09192F] dark:hover:text-white">
              About
            </a>
          </nav>

          <Link
            to={user ? '/dashboard' : '/login'}
            className="hidden shrink-0 rounded-full bg-[#09192F] px-5 py-2 text-xs font-semibold text-white shadow-[0_2px_8px_rgba(9,25,47,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#132C4E] whitespace-nowrap md:inline-flex dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            {user ? 'Dashboard' : 'Login'}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#EBEAE6] bg-[#F7F7F5] text-[#09192F] hover:bg-[#ECEBE6] md:hidden dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#EBEAE6] bg-white px-6 py-4 md:hidden dark:border-slate-600/80 dark:bg-[#2A374C]">
          <nav className="flex flex-col gap-1 text-sm font-medium text-[#374151] dark:text-slate-200">
            <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-[#F7F7F5] dark:hover:bg-slate-700">
              Home
            </Link>
            <a href={sectionHref('#features')} onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-[#F7F7F5] dark:hover:bg-slate-700">
              Features
            </a>
            <a href={sectionHref('#how-it-works')} onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-[#F7F7F5] dark:hover:bg-slate-700">
              How It Works
            </a>
            <a href={sectionHref('#about')} onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2.5 hover:bg-[#F7F7F5] dark:hover:bg-slate-700">
              About
            </a>
            <Link
              to={user ? '/dashboard' : '/login'}
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center rounded-full bg-[#09192F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#132C4E] dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              {user ? 'Dashboard' : 'Login'}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
