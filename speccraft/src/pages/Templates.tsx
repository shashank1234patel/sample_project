import { ArrowRight, FilePlus2, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardShell } from '../components/DashboardShell';
import { useApp } from '../context/AppContext';
import { SRS_TEMPLATES } from '../data/templates';
import type { TemplateItem } from '../types/srs';

export default function Templates() {
  const { user, upsertProject, generateDocumentFromProject, documentGenerating, pushToast } = useApp();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(SRS_TEMPLATES.map((t) => t.category)));
    return ['All', ...unique];
  }, []);

  const filtered = useMemo(() => {
    return SRS_TEMPLATES.filter((t) => {
      const matchesCat = category === 'All' || t.category === category;
      const q = search.trim().toLowerCase();
      const matchesQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [category, search]);

  const useTemplateInWizard = (tpl: TemplateItem) => {
    const project = tpl.buildProject(user?.name || 'Project Owner');
    upsertProject(project, `Loaded template: ${tpl.name}`);
    pushToast({ type: 'success', title: `Loaded ${tpl.name}` });
    navigate(`/projects/new?projectId=${encodeURIComponent(project.id)}`);
  };

  const generateDirectly = async (tpl: TemplateItem) => {
    const project = tpl.buildProject(user?.name || 'Project Owner');
    const doc = await generateDocumentFromProject(project);
    if (doc) navigate(`/documents/${doc.id}`);
  };

  return (
    <DashboardShell title="Templates">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#EBEAE6] bg-white p-1 dark:border-slate-600/80 dark:bg-[#2A374C]">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                  : 'text-[#5B6472] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8C93A0]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates..."
            aria-label="Filter templates"
            className="h-9 w-full rounded-xl border border-[#EBEAE6] bg-white pr-3 pl-9 text-xs text-[#09192F] focus:border-[#09192F]/35 focus:outline-none dark:border-slate-500/75 dark:bg-[#2A374C] dark:text-white"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D7D5CE] bg-white px-6 py-12 text-center dark:border-slate-500/75 dark:bg-[#2A374C]">
          <p className="text-sm font-semibold text-[#09192F] dark:text-white">No templates found</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
            }}
            className="mt-3 text-xs font-semibold text-[#09192F] hover:underline dark:text-amber-300"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => (
            <article
              key={tpl.id}
              className="flex flex-col justify-between rounded-2xl border border-[#EBEAE6] bg-white p-5 transition-colors hover:border-[#D7D5CE] dark:border-slate-600/80 dark:bg-[#2A374C] dark:hover:border-slate-700"
            >
              <div>
                <span className="inline-block rounded-lg bg-[#FFF8EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309] dark:bg-amber-900/40 dark:text-amber-300">
                  {tpl.category}
                </span>
                <h2 className="mt-3 text-base font-semibold text-[#09192F] dark:text-white">{tpl.name}</h2>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5B6472] dark:text-slate-400">
                  {tpl.summary}
                </p>
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-[#EBEAE6] pt-4 dark:border-slate-600/80">
                <button
                  type="button"
                  onClick={() => useTemplateInWizard(tpl)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#09192F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] whitespace-nowrap dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  <span>Customize</span>
                </button>
                <button
                  type="button"
                  onClick={() => generateDirectly(tpl)}
                  disabled={documentGenerating}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#EBEAE6] bg-white px-3.5 py-2 text-xs font-medium text-[#09192F] transition-colors hover:bg-[#F3F2EE] whitespace-nowrap dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
                >
                  <span>Use</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
