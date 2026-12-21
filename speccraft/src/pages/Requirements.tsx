import { ArrowRight, Edit3, FileText, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardShell } from '../components/DashboardShell';
import { useApp } from '../context/AppContext';
import type {
  FunctionalRequirement,
  NonFunctionalRequirement,
  PriorityLevel,
  ProjectData,
} from '../types/srs';
import { validateProjectRequirements } from '../utils/validateRequirements';

const NFR_CATEGORIES = [
  'Performance',
  'Security',
  'Reliability',
  'Scalability',
  'Usability',
  'Maintainability',
  'Availability',
  'Compatibility',
];

const FIELD_CLS =
  'h-10 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white';

type TabKey = 'functional' | 'nonfunctional' | 'technical' | 'system' | 'interfaces';

export default function Requirements() {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    upsertProject,
    generateDocumentFromProject,
    documentGenerating,
    pushToast,
  } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const paramId = searchParams.get('projectId');
  const selected = projects.find((p) => p.id === paramId) || activeProject || null;

  const [tab, setTab] = useState<TabKey>('functional');
  const [draft, setDraft] = useState<ProjectData | null>(selected ? structuredClone(selected) : null);

  const [editingFrId, setEditingFrId] = useState<string | null>(null);
  const [frTitle, setFrTitle] = useState('');
  const [frDesc, setFrDesc] = useState('');
  const [frPriority, setFrPriority] = useState<PriorityLevel>('High');
  const [frRole, setFrRole] = useState('');
  const [frExpected, setFrExpected] = useState('');

  const [nfrCategory, setNfrCategory] = useState('Performance');
  const [nfrCustomCat, setNfrCustomCat] = useState('');
  const [nfrDesc, setNfrDesc] = useState('');
  const [nfrMetric, setNfrMetric] = useState('');

  useEffect(() => {
    if (paramId && projects.some((p) => p.id === paramId)) {
      setActiveProjectId(paramId);
    }
  }, [paramId, projects, setActiveProjectId]);

  useEffect(() => {
    setDraft(selected ? structuredClone(selected) : null);
  }, [selected?.id]);

  if (!draft) {
    return (
      <DashboardShell title="Requirements">
        <div className="rounded-2xl border border-dashed border-[#D7D5CE] bg-white px-6 py-14 text-center dark:border-slate-500/75 dark:bg-[#2A374C]">
          <p className="text-sm font-semibold text-[#09192F] dark:text-white">No project selected</p>
          <Link
            to="/projects/new"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#09192F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
          >
            New SRS Project
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const report = validateProjectRequirements(draft);

  const persist = (next: ProjectData, notice?: string) => {
    setDraft(next);
    upsertProject(next);
    if (notice) pushToast({ type: 'success', title: notice });
  };

  const nextFrCode = (list: FunctionalRequirement[]) => {
    const maxNum = list.reduce((acc, item) => {
      const m = item.id.match(/(\d+)$/);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    return `FR-${String(maxNum + 1).padStart(3, '0')}`;
  };

  const nextNfrCode = (list: NonFunctionalRequirement[]) => {
    const maxNum = list.reduce((acc, item) => {
      const m = item.id.match(/(\d+)$/);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    return `NFR-${String(maxNum + 1).padStart(3, '0')}`;
  };

  const submitFr = () => {
    if (frTitle.trim().length < 3 || frDesc.trim().length < 8) {
      pushToast({ type: 'error', title: 'Add a title and description.' });
      return;
    }

    if (editingFrId) {
      const nextList = draft.functionalRequirements.map((r) =>
        r.id === editingFrId
          ? {
              ...r,
              title: frTitle.trim(),
              description: frDesc.trim(),
              priority: frPriority,
              userRole: frRole.trim() || 'All Users',
              expectedResult: frExpected.trim(),
              source: 'confirmed' as const,
            }
          : r
      );
      persist({ ...draft, functionalRequirements: nextList }, `Updated ${editingFrId}`);
      setEditingFrId(null);
    } else {
      const newReq: FunctionalRequirement = {
        id: nextFrCode(draft.functionalRequirements),
        title: frTitle.trim(),
        description: frDesc.trim(),
        priority: frPriority,
        userRole: frRole.trim() || 'All Users',
        expectedResult: frExpected.trim(),
        source: 'confirmed',
      };
      persist(
        { ...draft, functionalRequirements: [...draft.functionalRequirements, newReq] },
        `Added ${newReq.id}`
      );
    }
    setFrTitle('');
    setFrDesc('');
    setFrExpected('');
    setFrRole('');
    setFrPriority('High');
  };

  const startEditFr = (r: FunctionalRequirement) => {
    setEditingFrId(r.id);
    setFrTitle(r.title);
    setFrDesc(r.description);
    setFrPriority(r.priority);
    setFrRole(r.userRole);
    setFrExpected(r.expectedResult);
    setTab('functional');
  };

  const submitNfr = () => {
    const category = nfrCategory === '__custom__' ? nfrCustomCat.trim() : nfrCategory;
    if (!category || nfrDesc.trim().length < 8) {
      pushToast({ type: 'error', title: 'Add a category and description.' });
      return;
    }
    const newReq: NonFunctionalRequirement = {
      id: nextNfrCode(draft.nonFunctionalRequirements),
      category,
      description: nfrDesc.trim(),
      metric: nfrMetric.trim(),
      source: 'confirmed',
    };
    persist(
      { ...draft, nonFunctionalRequirements: [...draft.nonFunctionalRequirements, newReq] },
      `Added ${newReq.id}`
    );
    setNfrDesc('');
    setNfrMetric('');
    setNfrCustomCat('');
  };

  const handleGenerateSRS = async () => {
    if (!draft) return;
    const doc = await generateDocumentFromProject(draft);
    if (doc) navigate(`/documents/${doc.id}`);
  };

  return (
    <DashboardShell
      title="Requirements"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={draft.id}
            onChange={(e) => {
              setActiveProjectId(e.target.value);
              navigate(`/requirements?projectId=${encodeURIComponent(e.target.value)}`);
            }}
            aria-label="Active project"
            className="h-9 max-w-[200px] rounded-xl border border-[#EBEAE6] bg-white px-3 text-xs font-semibold text-[#09192F] dark:border-slate-500/75 dark:bg-[#2A374C] dark:text-slate-100"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleGenerateSRS}
            disabled={documentGenerating}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#09192F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] whitespace-nowrap dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Generate SRS</span>
          </button>
        </div>
      }
    >
      {/* Readiness bar */}
      <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-[#EBEAE6] bg-white px-5 py-3.5 sm:flex-row sm:items-center dark:border-slate-600/80 dark:bg-[#2A374C]">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-bold text-[#09192F] tabular-nums dark:text-white">
            {report.score}%
          </span>
          <span className="text-xs text-[#5B6472] dark:text-slate-400">
            {report.missingAreas.length > 0
              ? `Missing: ${report.missingAreas.slice(0, 3).join(', ')}`
              : 'Ready to generate SRS'}
          </span>
        </div>
        <Link
          to={`/ai-assistant?projectId=${encodeURIComponent(draft.id)}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#FFF8EB] px-3.5 py-1.5 text-xs font-semibold text-[#B45309] ring-1 ring-[#F7CE8A] hover:bg-[#FEF0D1] whitespace-nowrap dark:bg-amber-900/30 dark:text-amber-200 dark:ring-amber-700/60"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>AI Review</span>
        </Link>
      </div>

      {/* Category tabs */}
      <div className="mb-5 flex flex-wrap gap-1 rounded-xl border border-[#EBEAE6] bg-white p-1 dark:border-slate-600/80 dark:bg-[#2A374C]">
        {(
          [
            ['functional', `Functional (${draft.functionalRequirements.length})`],
            ['nonfunctional', `Quality (${draft.nonFunctionalRequirements.length})`],
            ['technical', 'Technical'],
            ['system', 'System'],
            ['interfaces', 'Interfaces'],
          ] as Array<[TabKey, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === key
                ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                : 'text-[#5B6472] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'functional' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-600/80 dark:bg-[#2A374C]">
            <h2 className="text-sm font-bold text-[#09192F] dark:text-white">
              {editingFrId ? `Edit ${editingFrId}` : 'Add Requirement'}
            </h2>
            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={frTitle}
                onChange={(e) => setFrTitle(e.target.value)}
                placeholder="Title"
                className={FIELD_CLS}
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={frPriority}
                  onChange={(e) => setFrPriority(e.target.value as PriorityLevel)}
                  aria-label="Priority"
                  className={FIELD_CLS}
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
                <input
                  type="text"
                  value={frRole}
                  onChange={(e) => setFrRole(e.target.value)}
                  placeholder="Role"
                  className={FIELD_CLS}
                />
              </div>
              <textarea
                rows={2}
                value={frDesc}
                onChange={(e) => setFrDesc(e.target.value)}
                placeholder="What should the system do?"
                className="rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none sm:col-span-2 dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
              />
              <input
                type="text"
                value={frExpected}
                onChange={(e) => setFrExpected(e.target.value)}
                placeholder="Expected result (optional)"
                className={`${FIELD_CLS} sm:col-span-2`}
              />
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={submitFr}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#09192F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{editingFrId ? 'Save' : 'Add'}</span>
              </button>
              {editingFrId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFrId(null);
                    setFrTitle('');
                    setFrDesc('');
                    setFrExpected('');
                    setFrRole('');
                  }}
                  className="rounded-xl border border-[#EBEAE6] px-4 py-2 text-xs font-medium text-[#5B6472] hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:text-slate-300"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#EBEAE6] bg-white dark:border-slate-600/80 dark:bg-[#2A374C]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#EBEAE6] text-xs font-medium text-[#5B6472] dark:border-slate-600/80 dark:text-slate-400">
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Requirement</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEAE6] dark:divide-slate-600/70">
                {draft.functionalRequirements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-xs text-[#5B6472]">
                      No requirements yet. Add one above or use AI Assistant.
                    </td>
                  </tr>
                ) : (
                  draft.functionalRequirements.map((fr) => (
                    <tr key={fr.id} className="align-top hover:bg-[#F7F7F5]/70 dark:hover:bg-slate-700/40">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#09192F] tabular-nums whitespace-nowrap dark:text-amber-300">
                        {fr.id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#09192F] dark:text-white">
                          {fr.title}
                          {fr.source === 'ai-suggested' && (
                            <span className="ml-2 rounded-full bg-[#FFF8EB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309] dark:bg-amber-900/40 dark:text-amber-300">
                              AI
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#5B6472] dark:text-slate-400">
                          {fr.description}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5B6472] whitespace-nowrap dark:text-slate-300">
                        {fr.userRole}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap">
                        <span
                          className={
                            fr.priority === 'High'
                              ? 'text-red-700 dark:text-red-400'
                              : fr.priority === 'Medium'
                              ? 'text-[#B45309] dark:text-amber-400'
                              : 'text-[#5B6472] dark:text-slate-400'
                          }
                        >
                          {fr.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => startEditFr(fr)}
                          aria-label={`Edit ${fr.id}`}
                          className="rounded-full p-1.5 text-[#5B6472] hover:bg-[#F3F2EE] hover:text-[#09192F] dark:hover:bg-slate-700 dark:hover:text-white"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            persist(
                              {
                                ...draft,
                                functionalRequirements: draft.functionalRequirements.filter((x) => x.id !== fr.id),
                              },
                              `Removed ${fr.id}`
                            )
                          }
                          aria-label={`Delete ${fr.id}`}
                          className="rounded-full p-1.5 text-[#5B6472] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'nonfunctional' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-600/80 dark:bg-[#2A374C]">
            <h2 className="text-sm font-bold text-[#09192F] dark:text-white">Add Quality Requirement</h2>
            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={nfrCategory}
                onChange={(e) => setNfrCategory(e.target.value)}
                aria-label="Category"
                className={FIELD_CLS}
              >
                {NFR_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__custom__">Custom...</option>
              </select>
              {nfrCategory === '__custom__' ? (
                <input
                  type="text"
                  value={nfrCustomCat}
                  onChange={(e) => setNfrCustomCat(e.target.value)}
                  placeholder="Custom category"
                  className={FIELD_CLS}
                />
              ) : (
                <input
                  type="text"
                  value={nfrMetric}
                  onChange={(e) => setNfrMetric(e.target.value)}
                  placeholder="Metric (e.g., < 400 ms)"
                  className={FIELD_CLS}
                />
              )}
              {nfrCategory === '__custom__' && (
                <input
                  type="text"
                  value={nfrMetric}
                  onChange={(e) => setNfrMetric(e.target.value)}
                  placeholder="Metric"
                  className={`${FIELD_CLS} sm:col-span-2`}
                />
              )}
              <textarea
                rows={2}
                value={nfrDesc}
                onChange={(e) => setNfrDesc(e.target.value)}
                placeholder="Describe the quality goal."
                className="rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none sm:col-span-2 dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
              />
            </div>
            <button
              type="button"
              onClick={submitNfr}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#09192F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          <div className="divide-y divide-[#EBEAE6] rounded-2xl border border-[#EBEAE6] bg-white dark:divide-slate-600/70 dark:border-slate-600/80 dark:bg-[#2A374C]">
            {draft.nonFunctionalRequirements.length === 0 ? (
              <p className="px-5 py-10 text-center text-xs text-[#5B6472]">No quality requirements yet.</p>
            ) : (
              draft.nonFunctionalRequirements.map((nfr) => (
                <div key={nfr.id} className="flex items-start justify-between gap-4 p-5">
                  <div>
                    <p className="text-xs text-[#5B6472] dark:text-slate-400">
                      <span className="font-mono font-semibold text-[#09192F] tabular-nums dark:text-amber-300">
                        {nfr.id}
                      </span>
                      <span className="mx-1.5">·</span>
                      <span className="font-semibold text-[#09192F] dark:text-white">{nfr.category}</span>
                    </p>
                    <p className="mt-1 text-sm text-[#4B5563] dark:text-slate-300">{nfr.description}</p>
                    {nfr.metric && (
                      <p className="mt-1 text-xs text-[#5B6472] dark:text-slate-400">Target: {nfr.metric}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      persist(
                        {
                          ...draft,
                          nonFunctionalRequirements: draft.nonFunctionalRequirements.filter((x) => x.id !== nfr.id),
                        },
                        `Removed ${nfr.id}`
                      )
                    }
                    aria-label={`Delete ${nfr.id}`}
                    className="rounded-full p-1.5 text-[#8C93A0] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'technical' && (
        <div className="rounded-2xl border border-[#EBEAE6] bg-white p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                ['frontend', 'Frontend', 'React, TypeScript, Tailwind'],
                ['backend', 'Backend', 'Node.js, Express'],
                ['database', 'Database', 'PostgreSQL, MongoDB'],
                ['hosting', 'Hosting', 'Cloud Run, AWS, Vercel'],
                ['languages', 'Languages', 'TypeScript, Python, SQL'],
                ['externalApis', 'APIs', 'Stripe, SMTP, Maps'],
              ] as Array<[keyof ProjectData['technical'], string, string]>
            ).map(([field, label, placeholder]) => (
              <div key={field}>
                <label className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">{label}</label>
                <input
                  type="text"
                  value={draft.technical[field]}
                  onChange={(e) => setDraft({ ...draft, technical: { ...draft.technical, [field]: e.target.value } })}
                  placeholder={placeholder}
                  className={`mt-1.5 w-full ${FIELD_CLS}`}
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">Integrations</label>
              <textarea
                rows={2}
                value={draft.technical.integrations}
                onChange={(e) =>
                  setDraft({ ...draft, technical: { ...draft.technical, integrations: e.target.value } })
                }
                placeholder="SSO, webhooks, analytics..."
                className="mt-1.5 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 text-sm focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => persist(draft, 'Saved')}
            className="mt-5 rounded-xl bg-[#09192F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
          >
            Save
          </button>
        </div>
      )}

      {tab === 'system' && (
        <div className="rounded-2xl border border-[#EBEAE6] bg-white p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                ['hardware', 'Hardware', '4 GB RAM client; 4 vCPU server'],
                ['software', 'Software', 'Node.js 20+, PostgreSQL 15+'],
                ['network', 'Network', 'HTTPS broadband'],
                ['browsers', 'Browsers', 'Chrome, Firefox, Edge, Safari'],
              ] as Array<[keyof ProjectData['system'], string, string]>
            ).map(([field, label, placeholder]) => (
              <div key={field}>
                <label className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">{label}</label>
                <input
                  type="text"
                  value={draft.system[field]}
                  onChange={(e) => setDraft({ ...draft, system: { ...draft.system, [field]: e.target.value } })}
                  placeholder={placeholder}
                  className={`mt-1.5 w-full ${FIELD_CLS}`}
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Operating systems
              </label>
              <input
                type="text"
                value={draft.system.operatingSystems}
                onChange={(e) => setDraft({ ...draft, system: { ...draft.system, operatingSystems: e.target.value } })}
                placeholder="Windows, macOS, Linux, iOS, Android"
                className={`mt-1.5 w-full ${FIELD_CLS}`}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => persist(draft, 'Saved')}
            className="mt-5 rounded-xl bg-[#09192F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
          >
            Save
          </button>
        </div>
      )}

      {tab === 'interfaces' && (
        <div className="rounded-2xl border border-[#EBEAE6] bg-white p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
          <div className="space-y-4">
            {(
              [
                ['userInterface', 'User interface', 'Responsive web UI, accessibility...'],
                ['hardwareInterface', 'Hardware interface', 'Scanners, printers, or none'],
                ['softwareInterface', 'Software interface', 'REST APIs, webhooks, SDKs'],
                ['communicationInterface', 'Communication', 'HTTPS, WebSockets, email/SMS'],
              ] as Array<[keyof ProjectData['interfaces'], string, string]>
            ).map(([field, label, placeholder]) => (
              <div key={field}>
                <label className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">{label}</label>
                <textarea
                  rows={2}
                  value={draft.interfaces[field]}
                  onChange={(e) => setDraft({ ...draft, interfaces: { ...draft.interfaces, [field]: e.target.value } })}
                  placeholder={placeholder}
                  className="mt-1.5 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 text-sm focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => persist(draft, 'Saved')}
            className="mt-5 rounded-xl bg-[#09192F] px-5 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
          >
            Save
          </button>
        </div>
      )}

      <div className="mt-6 flex items-center justify-end gap-2.5">
        <Link
          to={`/ai-assistant?projectId=${encodeURIComponent(draft.id)}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBEAE6] bg-white px-4 py-2.5 text-sm font-medium text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200"
        >
          <Sparkles className="h-4 w-4 text-[#F59E0B]" />
          <span>AI Assistant</span>
        </Link>
        <button
          type="button"
          onClick={handleGenerateSRS}
          disabled={documentGenerating}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#09192F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
        >
          <span>Generate SRS</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </DashboardShell>
  );
}
