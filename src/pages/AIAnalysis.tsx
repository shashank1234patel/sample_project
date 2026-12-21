import {
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Lightbulb,
  Loader2,
  MessageSquare,
  Plus,
  Sparkles,
  Wand2,
} from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AIChat } from '../components/AIChat';
import { DashboardShell } from '../components/DashboardShell';
import { useApp } from '../context/AppContext';
import {
  analyzeProjectIdea,
  generateAdditionalRequirements,
  improveRequirement,
  reviewProjectWithAI,
} from '../services/aiService';
import type {
  IdeaAnalysisResult,
  ProjectReviewResult,
  RequirementImprovementResult,
} from '../types/srs';
import { makeId } from '../utils/formatDate';

type ToolTab = 'idea' | 'improve' | 'review' | 'chat';

const EXAMPLES: Array<{
  mode: ToolTab;
  text: string;
  icon: typeof Lightbulb;
}> = [
  {
    mode: 'idea',
    text: 'A college portal for attendance, grades, and fee payments',
    icon: Lightbulb,
  },
  {
    mode: 'improve',
    text: 'Login should be fast, easy, and secure for all users',
    icon: Wand2,
  },
  {
    mode: 'review',
    text: 'Check my active project for missing requirements or gaps',
    icon: CheckCircle2,
  },
  {
    mode: 'chat',
    text: 'Suggest essential security requirements for a web app',
    icon: MessageSquare,
  },
];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 18) return 'Good Afternoon';
  return 'Good Evening';
}

export default function AIAnalysis() {
  const {
    user,
    projects,
    activeProject,
    setActiveProjectId,
    createBlankProject,
    upsertProject,
    generateDocumentFromProject,
    documentGenerating,
    settings,
    updateSettings,
    serverAIConfigured,
    pushToast,
  } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const paramId = searchParams.get('projectId');
  const project = projects.find((p) => p.id === paramId) || activeProject || null;

  const [tab, setTab] = useState<ToolTab>('idea');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [ideaInput, setIdeaInput] = useState('');
  const [ideaResult, setIdeaResult] = useState<IdeaAnalysisResult | null>(null);
  const [ideaSource, setIdeaSource] = useState<'live' | 'demo' | null>(null);

  const [reqTitle, setReqTitle] = useState('');
  const [reqDesc, setReqDesc] = useState('');
  const [reqRole, setReqRole] = useState('');
  const [improveResult, setImproveResult] = useState<RequirementImprovementResult | null>(null);
  const [improveSource, setImproveSource] = useState<'live' | 'demo' | null>(null);

  const [reviewResult, setReviewResult] = useState<ProjectReviewResult | null>(null);
  const [reviewSource, setReviewSource] = useState<'live' | 'demo' | null>(null);

  const [genFocus, setGenFocus] = useState('');
  const [chatSeed, setChatSeed] = useState('');

  const mode = settings.aiMode;
  const firstName = user?.name ? user.name.split(' ')[0] : '';

  const handleAnalyzeIdea = async (customText?: string) => {
    const text = (customText ?? ideaInput).trim();
    if (text.length < 10) {
      setError('Describe your idea in at least 10 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await analyzeProjectIdea(text, mode);
      setIdeaResult(res.result);
      setIdeaSource(res.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const applyIdeaAsNewProject = () => {
    if (!ideaResult) return;
    const newProject = createBlankProject({
      name: ideaResult.projectName || 'AI Analyzed Project',
      description: ideaResult.summary,
      objectives: {
        purpose: ideaResult.objectives[0] || ideaResult.summary,
        problemsSolved: '',
        expectedOutcomes: ideaResult.objectives.slice(1).join(' '),
        goals: ideaResult.objectives,
      },
      userRoles: ideaResult.userRoles.map((r) => ({
        id: makeId('role'),
        name: r.name,
        responsibilities: r.description,
        activities: '',
      })),
      scope: {
        included: ideaResult.scopeIncluded,
        excluded: ideaResult.scopeExcluded,
        boundaries: '',
        limitations: '',
      },
      functionalRequirements: ideaResult.functionalRequirements.map((f, i) => ({
        id: `FR-${String(i + 1).padStart(3, '0')}`,
        title: f.title,
        description: f.description,
        priority: f.priority,
        userRole: f.userRole,
        expectedResult: f.expectedResult,
        source: 'ai-suggested' as const,
      })),
      nonFunctionalRequirements: ideaResult.nonFunctionalRequirements.map((n, i) => ({
        id: `NFR-${String(i + 1).padStart(3, '0')}`,
        category: n.category,
        description: n.description,
        metric: n.metric,
        source: 'ai-suggested' as const,
      })),
      assumptions: ideaResult.assumptions,
    });
    upsertProject(newProject, `Created project: ${newProject.name}`);
    pushToast({ type: 'success', title: 'Project created' });
    navigate(`/requirements?projectId=${encodeURIComponent(newProject.id)}`);
  };

  const handleGenerateMore = async () => {
    if (!project) return;
    setError('');
    setLoading(true);
    try {
      const res = await generateAdditionalRequirements(project, genFocus, mode);
      const startFr = project.functionalRequirements.length;
      const startNfr = project.nonFunctionalRequirements.length;
      const updated = {
        ...project,
        functionalRequirements: [
          ...project.functionalRequirements,
          ...res.functionalRequirements.map((f, idx) => ({
            id: `FR-${String(startFr + idx + 1).padStart(3, '0')}`,
            title: f.title,
            description: f.description,
            priority: f.priority,
            userRole: f.userRole,
            expectedResult: f.expectedResult,
            source: 'ai-suggested' as const,
          })),
        ],
        nonFunctionalRequirements: [
          ...project.nonFunctionalRequirements,
          ...res.nonFunctionalRequirements.map((n, idx) => ({
            id: `NFR-${String(startNfr + idx + 1).padStart(3, '0')}`,
            category: n.category,
            description: n.description,
            metric: n.metric,
            source: 'ai-suggested' as const,
          })),
        ],
      };
      upsertProject(updated, `Added requirements to ${project.name}`);
      pushToast({
        type: 'success',
        title: `Added ${res.functionalRequirements.length} FR & ${res.nonFunctionalRequirements.length} NFR`,
      });
      setGenFocus('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate requirements.');
    } finally {
      setLoading(false);
    }
  };

  const handleImproveRequirement = async (customText?: string) => {
    const desc = (customText ?? reqDesc).trim();
    if (desc.length < 6) {
      setError('Enter a requirement to improve.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await improveRequirement(reqTitle, desc, reqRole, mode);
      setImproveResult(res.result);
      setImproveSource(res.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Improvement failed.');
    } finally {
      setLoading(false);
    }
  };

  const addImprovedToProject = () => {
    if (!project || !improveResult) return;
    const nextIdx = project.functionalRequirements.length + 1;
    upsertProject(
      {
        ...project,
        functionalRequirements: [
          ...project.functionalRequirements,
          {
            id: `FR-${String(nextIdx).padStart(3, '0')}`,
            title: improveResult.improvedTitle,
            description: improveResult.improvedDescription,
            priority: improveResult.suggestedPriority,
            userRole: reqRole.trim() || 'All Users',
            expectedResult: improveResult.expectedResult,
            source: 'ai-suggested',
          },
        ],
      },
      `Added improved requirement to ${project.name}`
    );
    pushToast({ type: 'success', title: `Added FR-${String(nextIdx).padStart(3, '0')}` });
  };

  const handleReviewProject = async () => {
    if (!project) {
      setError('Create or select a project first to run a review.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await reviewProjectWithAI(project, mode);
      setReviewResult(res.result);
      setReviewSource(res.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleExampleClick = (example: (typeof EXAMPLES)[number]) => {
    setError('');
    setTab(example.mode);
    if (example.mode === 'idea') {
      setIdeaInput(example.text);
    } else if (example.mode === 'improve') {
      setReqDesc(example.text);
    } else if (example.mode === 'review') {
      void handleReviewProject();
    } else {
      setChatSeed(example.text);
    }
  };

  const handlePrimarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'idea') void handleAnalyzeIdea();
    else if (tab === 'improve') void handleImproveRequirement();
    else if (tab === 'review') void handleReviewProject();
  };

  const hasResult =
    (tab === 'idea' && Boolean(ideaResult)) ||
    (tab === 'improve' && Boolean(improveResult)) ||
    (tab === 'review' && Boolean(reviewResult));

  return (
    <DashboardShell hideHeader>
      {/* Top quiet context row */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {projects.length > 0 && (
            <select
              value={project?.id || ''}
              onChange={(e) => setActiveProjectId(e.target.value)}
              aria-label="Active project context"
              className="h-8.5 max-w-[210px] rounded-xl border border-[#EBEAE6] bg-white px-3 text-xs font-semibold text-[#09192F] focus:border-[#09192F]/35 focus:outline-none dark:border-slate-500/75 dark:bg-[#2A374C] dark:text-slate-100"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <span className="hidden text-xs text-[#8C93A0] sm:inline">
            {mode === 'live'
              ? serverAIConfigured
                ? 'Live Gemini AI ready'
                : 'API key not set — switch to Offline'
              : 'Offline templates'}
          </span>
        </div>

        <div className="flex items-center rounded-xl border border-[#EBEAE6] bg-white p-0.5 dark:border-slate-500/75 dark:bg-[#2A374C]">
          <button
            type="button"
            onClick={() => updateSettings({ aiMode: 'live' })}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'live'
                ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                : 'text-[#5B6472] hover:text-[#09192F] dark:text-slate-400'
            }`}
          >
            Live AI
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ aiMode: 'demo' })}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'demo'
                ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                : 'text-[#5B6472] hover:text-[#09192F] dark:text-slate-400'
            }`}
          >
            Offline
          </button>
        </div>
      </div>

      {/* Centered calm AI hero */}
      <div className={`mx-auto max-w-3xl ${hasResult || tab === 'chat' ? 'pt-2' : 'pt-6 sm:pt-12'}`}>
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#D97706] shadow-[0_10px_28px_rgba(245,158,11,0.38)]">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#09192F] sm:text-4xl dark:text-white">
            {getGreeting()}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="mt-1 font-display text-2xl font-bold tracking-tight text-[#09192F] sm:text-4xl dark:text-white">
            What do you want <span className="text-[#F59E0B]">to spec?</span>
          </p>
        </div>

        {/* Mode chips + Unified composer */}
        {tab === 'chat' ? (
          <div className="mt-8 space-y-4">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {(
                [
                  ['idea', 'Idea'],
                  ['improve', 'Improve'],
                  ['review', 'Review'],
                  ['chat', 'Chat'],
                ] as Array<[ToolTab, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setTab(key);
                    setError('');
                  }}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    tab === key
                      ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                      : 'border border-[#EBEAE6] bg-white text-[#5B6472] hover:text-[#09192F] dark:border-slate-500/75 dark:bg-[#2A374C] dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <AIChat project={project} aiMode={mode} initialPrompt={chatSeed} />
          </div>
        ) : (
          <form
            onSubmit={handlePrimarySubmit}
            className="mt-8 rounded-2xl border border-[#EBEAE6] bg-white p-4 shadow-[0_8px_28px_rgba(9,25,47,0.04)] transition-colors focus-within:border-[#F7CE8A] dark:border-slate-600/80 dark:bg-[#2A374C] dark:focus-within:border-amber-700/70"
          >
            {tab === 'idea' && (
              <textarea
                rows={3}
                value={ideaInput}
                onChange={(e) => setIdeaInput(e.target.value)}
                placeholder="Describe your software idea and AI will structure objectives, roles, and requirements..."
                className="w-full resize-none bg-transparent text-sm leading-relaxed text-[#09192F] placeholder:text-[#8C93A0] focus:outline-none dark:text-white dark:placeholder:text-slate-400"
              />
            )}

            {tab === 'improve' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={reqTitle}
                    onChange={(e) => setReqTitle(e.target.value)}
                    placeholder="Title (optional)"
                    className="h-9 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 text-xs text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/30 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
                  />
                  <input
                    type="text"
                    value={reqRole}
                    onChange={(e) => setReqRole(e.target.value)}
                    placeholder="User role (optional)"
                    className="h-9 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 text-xs text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/30 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
                  />
                </div>
                <textarea
                  rows={2}
                  value={reqDesc}
                  onChange={(e) => setReqDesc(e.target.value)}
                  placeholder='Paste a rough requirement, e.g., "Login should be fast and secure."'
                  className="w-full resize-none bg-transparent text-sm leading-relaxed text-[#09192F] placeholder:text-[#8C93A0] focus:outline-none dark:text-white dark:placeholder:text-slate-400"
                />
              </div>
            )}

            {tab === 'review' && (
              <div className="py-3 text-sm text-[#5B6472] dark:text-slate-300">
                {project ? (
                  <span>
                    Ready to check <strong className="font-semibold text-[#09192F] dark:text-white">{project.name}</strong> for missing requirements, conflicts, and suggestions.
                  </span>
                ) : (
                  <span>Select or create a project above to run a completeness review.</span>
                )}
              </div>
            )}

            {/* Bottom toolbar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#EBEAE6] pt-3 dark:border-slate-600/80">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['idea', 'Idea'],
                    ['improve', 'Improve'],
                    ['review', 'Review'],
                    ['chat', 'Chat'],
                  ] as Array<[ToolTab, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setTab(key);
                      setError('');
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      tab === key
                        ? 'bg-[#FFF8EB] text-[#B45309] ring-1 ring-[#F7CE8A] dark:bg-amber-900/40 dark:text-amber-300 dark:ring-amber-800/60'
                        : 'border border-[#EBEAE6] bg-white text-[#5B6472] hover:bg-[#F7F7F5] hover:text-[#09192F] dark:border-slate-500/75 dark:bg-slate-700/60 dark:text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {tab === 'idea' && project && (
                  <div className="hidden items-center gap-1.5 sm:flex">
                    <input
                      type="text"
                      value={genFocus}
                      onChange={(e) => setGenFocus(e.target.value)}
                      placeholder="Focus topic..."
                      className="h-8 w-28 rounded-lg border border-[#EBEAE6] bg-[#F7F7F5] px-2.5 text-xs text-[#09192F] placeholder:text-[#8C93A0] focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleGenerateMore}
                      title={`Add requirements to ${project.name}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#EBEAE6] bg-white px-2.5 text-xs font-medium text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || (tab === 'review' && !project)}
                  aria-label="Run AI assistant"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#09192F] text-white transition-colors hover:bg-[#132C4E] disabled:opacity-45 dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </form>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-700/70 dark:bg-red-900/40 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Example starter tiles */}
        {tab !== 'chat' && !hasResult && (
          <div className="mt-8">
            <p className="mb-3 text-[11px] font-semibold tracking-wider text-[#8C93A0] uppercase">
              Get started with an example below
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {EXAMPLES.map((example) => {
                const Icon = example.icon;
                return (
                  <button
                    key={example.text}
                    type="button"
                    onClick={() => handleExampleClick(example)}
                    className="group flex h-28 flex-col justify-between rounded-2xl border border-[#EBEAE6] bg-white p-4 text-left transition-all hover:border-[#F7CE8A] hover:shadow-[0_6px_20px_rgba(9,25,47,0.04)] dark:border-slate-600/80 dark:bg-[#2A374C] dark:hover:border-amber-800/60"
                  >
                    <p className="line-clamp-3 text-xs leading-relaxed text-[#4B5563] dark:text-slate-300">
                      {example.text}
                    </p>
                    <Icon className="h-4 w-4 text-[#8C93A0] transition-colors group-hover:text-[#F59E0B]" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Idea Result */}
        {tab === 'idea' && ideaResult && (
          <div className="mt-6 rounded-2xl border border-[#EBEAE6] bg-white p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
            <div className="flex flex-col justify-between gap-4 border-b border-[#EBEAE6] pb-4 sm:flex-row sm:items-center dark:border-slate-600/80">
              <div>
                <span className="text-[11px] font-semibold text-[#B45309] dark:text-amber-400">
                  {ideaSource === 'live' ? 'Live Gemini AI' : 'Offline Template'}
                </span>
                <h2 className="mt-0.5 text-lg font-bold text-[#09192F] dark:text-white">
                  {ideaResult.projectName}
                </h2>
              </div>
              <button
                type="button"
                onClick={applyIdeaAsNewProject}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#09192F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] whitespace-nowrap dark:bg-amber-500 dark:text-[#09192F]"
              >
                <span>Create Project</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#4B5563] dark:text-slate-300">{ideaResult.summary}</p>

            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold text-[#09192F] dark:text-white">Objectives</h3>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                  {ideaResult.objectives.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#09192F] dark:text-white">User Roles</h3>
                <ul className="mt-2 space-y-1.5 text-xs text-[#5B6472] dark:text-slate-400">
                  {ideaResult.userRoles.map((r) => (
                    <li key={r.name}>
                      <strong className="text-[#09192F] dark:text-slate-200">{r.name}:</strong> {r.description}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="text-xs font-semibold text-[#09192F] dark:text-white">
                Requirements ({ideaResult.functionalRequirements.length})
              </h3>
              <div className="mt-2 divide-y divide-[#EBEAE6] rounded-xl border border-[#EBEAE6] dark:divide-slate-600/70 dark:border-slate-500/75">
                {ideaResult.functionalRequirements.map((f, i) => (
                  <div key={`${f.title}-${i}`} className="p-3.5 text-xs">
                    <p className="font-semibold text-[#09192F] dark:text-white">
                      {f.title} · {f.priority}
                    </p>
                    <p className="mt-1 text-[#5B6472] dark:text-slate-400">{f.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Improve Result */}
        {tab === 'improve' && improveResult && (
          <div className="mt-6 rounded-2xl border border-[#EBEAE6] bg-white p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
            <div className="flex flex-col justify-between gap-3 border-b border-[#EBEAE6] pb-4 sm:flex-row sm:items-center dark:border-slate-600/80">
              <div>
                <span className="text-[11px] font-semibold text-[#B45309] dark:text-amber-400">
                  {improveSource === 'live' ? 'Live Gemini AI' : 'Offline Template'}
                </span>
                <h2 className="mt-0.5 text-base font-bold text-[#09192F] dark:text-white">
                  {improveResult.improvedTitle} · {improveResult.suggestedPriority}
                </h2>
              </div>
              {project && (
                <button
                  type="button"
                  onClick={addImprovedToProject}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#09192F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add to {project.name.split(' ')[0]}</span>
                </button>
              )}
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <p className="rounded-xl border border-[#D4ECD9] bg-[#F2FBF4] p-4 text-[#09192F] dark:border-emerald-700/60 dark:bg-emerald-900/25 dark:text-slate-100">
                {improveResult.improvedDescription}
              </p>
              <p className="text-xs text-[#5B6472] dark:text-slate-300">
                <strong className="text-[#09192F] dark:text-white">Expected:</strong> {improveResult.expectedResult}
              </p>
              <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-[#09192F] dark:text-white">Issues found</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                    {improveResult.ambiguitiesFound.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#09192F] dark:text-white">Missing details</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                    {improveResult.missingInformation.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Review Result */}
        {tab === 'review' && reviewResult && (
          <div className="mt-6 rounded-2xl border border-[#EBEAE6] bg-white p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EBEAE6] pb-4 dark:border-slate-600/80">
              <div>
                <span className="text-[11px] font-semibold text-[#B45309] dark:text-amber-400">
                  {reviewSource === 'live' ? 'Live Gemini AI' : 'Offline Review'}
                </span>
                <p className="mt-1 text-sm text-[#4B5563] dark:text-slate-300">{reviewResult.summary}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-display text-3xl font-bold text-[#09192F] tabular-nums dark:text-white">
                  {reviewResult.completenessScore}%
                </span>
                {project && (
                  <button
                    type="button"
                    disabled={documentGenerating}
                    onClick={async () => {
                      const doc = await generateDocumentFromProject(project);
                      if (doc) navigate(`/documents/${doc.id}`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#09192F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
                  >
                    <span>Generate SRS</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold text-[#09192F] dark:text-white">Missing</h3>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                  {reviewResult.missingRequirements.length > 0 ? (
                    reviewResult.missingRequirements.map((m) => <li key={m}>{m}</li>)
                  ) : (
                    <li>No major gaps found.</li>
                  )}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#09192F] dark:text-white">Conflicts</h3>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                  {reviewResult.potentialConflicts.length > 0 ? (
                    reviewResult.potentialConflicts.map((c) => <li key={c}>{c}</li>)
                  ) : (
                    <li>None found.</li>
                  )}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#09192F] dark:text-white">Suggestions</h3>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                  {reviewResult.suggestions.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#09192F] dark:text-white">Questions</h3>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-400">
                  {reviewResult.followUpQuestions.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
