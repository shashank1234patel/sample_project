import { Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { settings, setTheme } = useApp();
  const isDark = settings.theme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#EBEAE6] bg-white text-[#4B5563] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#09192F] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600 dark:hover:text-white ${className}`}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
