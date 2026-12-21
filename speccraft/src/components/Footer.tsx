import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-[#EBEAE6] bg-white dark:border-slate-600/80 dark:bg-[#2A374C]">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link to="/" className="font-display text-lg font-bold tracking-tight text-[#09192F] dark:text-white">
              SpecCraft
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#5A6270] dark:text-slate-400">
              Turn your software ideas into structured, editable, and exportable SRS documents.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-[#09192F] dark:text-slate-100">Product</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#5A6270] dark:text-slate-400">
              <li><a href="/#features" className="hover:text-[#09192F] dark:hover:text-white">Features</a></li>
              <li><a href="/#how-it-works" className="hover:text-[#09192F] dark:hover:text-white">How It Works</a></li>
              <li><Link to="/templates" className="hover:text-[#09192F] dark:hover:text-white">SRS Templates</Link></li>
              <li><Link to="/dashboard" className="hover:text-[#09192F] dark:hover:text-white">Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-[#09192F] dark:text-slate-100">Workspace</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#5A6270] dark:text-slate-400">
              <li><Link to="/projects/new" className="hover:text-[#09192F] dark:hover:text-white">Create New SRS</Link></li>
              <li><Link to="/ai-assistant" className="hover:text-[#09192F] dark:hover:text-white">SpecCraft AI</Link></li>
              <li><Link to="/documents" className="hover:text-[#09192F] dark:hover:text-white">My Documents</Link></li>
              <li><Link to="/help" className="hover:text-[#09192F] dark:hover:text-white">Help & Support</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-[#09192F] dark:text-slate-100">Contact</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#5A6270] dark:text-slate-400">
              <li>hello@speccraft.local</li>
              <li>IEEE-830 Structured Output</li>
              <li>PDF & DOCX Export Ready</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#F0EFEA] pt-6 text-xs text-[#6B7280] sm:flex-row sm:items-center dark:border-slate-600/80 dark:text-slate-400">
          <p>© {new Date().getFullYear()} SpecCraft. Built for clear software specification.</p>
          <p>Demo mode stores projects locally in your browser.</p>
        </div>
      </div>
    </footer>
  );
}
