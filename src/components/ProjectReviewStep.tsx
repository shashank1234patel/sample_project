import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Cpu,
  Edit3,
  FileText,
  Info,
  ListChecks,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  AIMode,
  FullProjectAnalysis,
  PriorityLevel,
  TechRecommendationItem,
} from '../types/srs';
import { makeId } from '../utils/formatDate';

type RegenerableField =
  | 'systemArchitecture'
  | 'frontendArchitecture'
  | 'backendArchitecture'
  | 'databaseNotes'
  | 'apiIntegrationsNotes'
  | 'authenticationRequirements'
  | 'deploymentSummary';

interface ProjectReviewStepProps {
  analysis: FullProjectAnalysis;
  source: AIMode;
  regeneratingKey: string | null;
  onChange: (next: FullProjectAnalysis) => void;
  onBackToIdea: () => void;
  onGenerateSRS: () => void;
  onRegenerateField: (field: RegenerableField, label: string) => void;
}

const INPUT_CLS =
  'h-9 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 text-xs text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white dark:placeholder:text-slate-400';
const TEXTAREA_CLS =
  'w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3 text-xs text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white dark:placeholder:text-slate-400';

const PRIORITY_STYLE: Record<PriorityLevel, string> = {
  High: 'bg-[#FFF8EB] text-[#9A5B00] dark:bg-amber-900/40 dark:text-amber-200',
  Medium: 'bg-[#F3F2EE] text-[#5B6472] dark:bg-slate-700 dark:text-slate-300',
  Low: 'bg-[#F2FBF4] text-[#2B7A3E] dark:bg-emerald-900/40 dark:text-emerald-300',
};

function AccordionHeader({
  icon: Icon,
  title,
  subtitle,
  isOpen,
  onToggle,
  rightSlot,
}: {
  icon: typeof Users;
  title: string;
  subtitle: string;
  isOpen: boolean;
  onToggle: () => void;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={onToggle}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F7F7F5] text-[#09192F] ring-1 ring-[#EBEAE6] dark:bg-slate-700 dark:text-amber-300 dark:ring-slate-500/80">
          <Icon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-bold text-[#09192F] dark:text-white">
            {title}
          </span>
          <span className="block truncate text-xs text-[#5B6472] dark:text-slate-400">
            {subtitle}
          </span>
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-2">
        {rightSlot}
        <button
          type="button"
          onClick={onToggle}
          aria-label={isOpen ? `Collapse ${title}` : `Expand ${title}`}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] text-[#5B6472] transition-colors hover:text-[#09192F] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-300"
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </div>
    </div>
  );
}

export function ProjectReviewStep({
  analysis,
  source,
  regeneratingKey,
  onChange,
  onBackToIdea,
  onGenerateSRS,
  onRegenerateField,
}: ProjectReviewStepProps) {
  // Simple accordion open states — keep default super clean & scannable
  const [openSummary, setOpenSummary] = useState(true);
  const [openTech, setOpenTech] = useState(true);
  const [openReqs, setOpenReqs] = useState(false);
  const [openExtra, setOpenExtra] = useState(false);

  // Per-section edit toggles (read-only calm prose by default!)
  const [editSummary, setEditSummary] = useState(false);
  const [editReqs, setEditReqs] = useState(false);
  const [editExtra, setEditExtra] = useState(false);

  // Expand / edit individual tech recommendation cards
  const [expandedTechId, setExpandedTechId] = useState<string | null>(null);
  const [editingTechId, setEditingTechId] = useState<string | null>(null);

  // Expand individual role detail
  const [selectedRoleIdx, setSelectedRoleIdx] = useState<number | null>(null);

  // Quick-add draft values
  const [newFeature, setNewFeature] = useState('');
  const [newObjective, setNewObjective] = useState('');
  const [newSecurity, setNewSecurity] = useState('');
  const [newScopeIn, setNewScopeIn] = useState('');
  const [newScopeOut, setNewScopeOut] = useState('');
  const [newEnhancement, setNewEnhancement] = useState('');

  const addItem = (
    field:
      | 'mainFeatures'
      | 'objectives'
      | 'securityRequirements'
      | 'scopeIncluded'
      | 'scopeExcluded'
      | 'futureEnhancements',
    value: string,
    clear: () => void
  ) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onChange({ ...analysis, [field]: [...analysis[field], trimmed] });
    clear();
  };

  const removeItem = (
    field:
      | 'mainFeatures'
      | 'objectives'
      | 'securityRequirements'
      | 'scopeIncluded'
      | 'scopeExcluded'
      | 'futureEnhancements',
    index: number
  ) => {
    onChange({ ...analysis, [field]: analysis[field].filter((_, i) => i !== index) });
  };

  const updateRec = (id: string, patch: Partial<TechRecommendationItem>) => {
    onChange({
      ...analysis,
      recommendations: analysis.recommendations.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const addRec = () => {
    const id = makeId('tech');
    onChange({
      ...analysis,
      recommendations: [
        ...analysis.recommendations,
        {
          id,
          layer: 'Additional Tool',
          technology: '',
          purpose: '',
          whySelected: '',
          essential: 'Optional',
          simplerAlternative: '',
        },
      ],
    });
    setOpenTech(true);
    setExpandedTechId(id);
    setEditingTechId(id);
  };

  const removeRec = (id: string) => {
    onChange({
      ...analysis,
      recommendations: analysis.recommendations.filter((r) => r.id !== id),
    });
    if (expandedTechId === id) setExpandedTechId(null);
    if (editingTechId === id) setEditingTechId(null);
  };

  const featureCount = analysis.mainFeatures.length || analysis.functionalRequirements.length;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Clean Header Card */}
      <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 sm:p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold ${
                source === 'live'
                  ? 'border-[#D4ECD9] bg-[#F2FBF4] text-[#2B7A3E] dark:border-emerald-700/60 dark:bg-emerald-900/25 dark:text-emerald-300'
                  : 'border-[#F7CE8A] bg-[#FFF8EB] text-[#9A5B00] dark:border-amber-700/60 dark:bg-amber-900/30 dark:text-amber-200'
              }`}
            >
              {source === 'live' ? (
                <Sparkles className="h-3 w-3" />
              ) : (
                <Info className="h-3 w-3" />
              )}
              {source === 'live' ? 'Live Gemini AI' : 'Demo Mode'}
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#09192F] dark:text-white">
              {analysis.projectName}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#5B6472] dark:text-slate-400">
              {analysis.overview}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToIdea}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBEAE6] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#09192F] transition-colors hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Edit Idea</span>
            </button>
            <button
              type="button"
              onClick={onGenerateSRS}
              className="inline-flex items-center gap-2 rounded-xl bg-[#09192F] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Generate SRS</span>
            </button>
          </div>
        </div>

        {/* Simple 3-number overview */}
        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[#EBEAE6] pt-4 dark:border-slate-600/80">
          <div className="rounded-xl bg-[#F7F7F5] px-3.5 py-2.5 dark:bg-slate-700/50">
            <span className="block text-lg font-bold tabular-nums text-[#09192F] dark:text-white">
              {analysis.userRoles.length}
            </span>
            <span className="text-[11px] font-medium text-[#5B6472] dark:text-slate-400">
              User Roles
            </span>
          </div>
          <div className="rounded-xl bg-[#F7F7F5] px-3.5 py-2.5 dark:bg-slate-700/50">
            <span className="block text-lg font-bold tabular-nums text-[#09192F] dark:text-white">
              {featureCount}
            </span>
            <span className="text-[11px] font-medium text-[#5B6472] dark:text-slate-400">
              Key Features
            </span>
          </div>
          <div className="rounded-xl bg-[#F7F7F5] px-3.5 py-2.5 dark:bg-slate-700/50">
            <span className="block text-lg font-bold tabular-nums text-[#09192F] dark:text-white">
              {analysis.recommendations.length}
            </span>
            <span className="text-[11px] font-medium text-[#5B6472] dark:text-slate-400">
              Tech Picks
            </span>
          </div>
        </div>
      </div>

      {/* Gentle conflict note if any */}
      {analysis.conflictsDetected.length > 0 && (
        <div className="rounded-2xl border border-[#F7CE8A] bg-[#FFF8EB] p-4 dark:border-amber-700/60 dark:bg-amber-900/30">
          <div className="flex items-center gap-2 text-xs font-bold text-[#9A5B00] dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Quick note to double-check</span>
          </div>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#5B4520] dark:text-amber-100/90">
            {analysis.conflictsDetected.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 1. PROJECT SUMMARY & USERS */}
      <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-600/80 dark:bg-[#2A374C]">
        <AccordionHeader
          icon={Users}
          title="Project Summary & Users"
          subtitle="What you are building and who will use it"
          isOpen={openSummary}
          onToggle={() => setOpenSummary((v) => !v)}
          rightSlot={
            openSummary ? (
              <button
                type="button"
                onClick={() => setEditSummary((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#EBEAE6] bg-white px-3 py-1.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200"
              >
                {editSummary ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#2B7A3E]" />
                    <span>Done</span>
                  </>
                ) : (
                  <>
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </>
                )}
              </button>
            ) : null
          }
        />

        {openSummary && (
          <div className="mt-5 space-y-5 border-t border-[#EBEAE6] pt-4 dark:border-slate-600/80">
            {!editSummary ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8C93A0]">
                      Main Purpose
                    </span>
                    <p className="mt-1 text-sm text-[#09192F] dark:text-slate-200">
                      {analysis.purpose || analysis.overview}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8C93A0]">
                      Who Uses It
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {analysis.userRoles.map((role, idx) => {
                        const active = selectedRoleIdx === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedRoleIdx(active ? null : idx)}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                              active
                                ? 'border-[#F7CE8A] bg-[#FFF8EB] text-[#09192F] dark:border-amber-600 dark:bg-amber-900/40 dark:text-amber-100'
                                : 'border-[#EBEAE6] bg-[#F7F7F5] text-[#09192F] hover:bg-white dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {role.name}
                          </button>
                        );
                      })}
                    </div>
                    {selectedRoleIdx !== null && analysis.userRoles[selectedRoleIdx] && (
                      <p className="mt-2 rounded-xl bg-[#F7F7F5] px-3 py-2 text-xs text-[#5B6472] dark:bg-slate-700/60 dark:text-slate-300">
                        <strong className="text-[#09192F] dark:text-white">
                          {analysis.userRoles[selectedRoleIdx].name}:
                        </strong>{' '}
                        {analysis.userRoles[selectedRoleIdx].responsibilities}
                      </p>
                    )}
                  </div>
                </div>

                {analysis.mainFeatures.length > 0 && (
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8C93A0]">
                      Main Features Included
                    </span>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {analysis.mainFeatures.map((feat, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2 rounded-xl bg-[#F2FBF4] px-3 py-2 text-xs font-medium text-[#09192F] ring-1 ring-[#D4ECD9] dark:bg-emerald-900/25 dark:text-emerald-100 dark:ring-emerald-900/50"
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2B7A3E] dark:text-emerald-400" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                      Project Name
                    </label>
                    <input
                      type="text"
                      value={analysis.projectName}
                      onChange={(e) => onChange({ ...analysis, projectName: e.target.value })}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                      Main Purpose
                    </label>
                    <input
                      type="text"
                      value={analysis.purpose}
                      onChange={(e) => onChange({ ...analysis, purpose: e.target.value })}
                      className={INPUT_CLS}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                    Short Description
                  </label>
                  <textarea
                    rows={2}
                    value={analysis.overview}
                    onChange={(e) => onChange({ ...analysis, overview: e.target.value })}
                    className={TEXTAREA_CLS}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                    Main Features
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newFeature}
                      onChange={(e) => setNewFeature(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addItem('mainFeatures', newFeature, () => setNewFeature(''));
                        }
                      }}
                      placeholder="Add a feature"
                      className={INPUT_CLS}
                    />
                    <button
                      type="button"
                      onClick={() => addItem('mainFeatures', newFeature, () => setNewFeature(''))}
                      className="shrink-0 rounded-xl bg-[#09192F] px-3.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                    >
                      Add
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {analysis.mainFeatures.map((feat, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D4ECD9] bg-[#F2FBF4] px-2.5 py-1 text-xs text-[#09192F] dark:border-emerald-700/60 dark:bg-emerald-900/25 dark:text-emerald-100"
                      >
                        <span>{feat}</span>
                        <button
                          type="button"
                          onClick={() => removeItem('mainFeatures', idx)}
                          className="text-[#5B6472] hover:text-red-600"
                          aria-label="Remove feature"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#5B6472] dark:text-slate-400">
                      User Roles
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...analysis,
                          userRoles: [
                            ...analysis.userRoles,
                            { name: '', responsibilities: '', permissions: '' },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#09192F] hover:text-[#F59E0B] dark:text-amber-300"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Add Role</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {analysis.userRoles.map((role, idx) => (
                      <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[160px_1fr_auto]">
                        <input
                          type="text"
                          value={role.name}
                          onChange={(e) => {
                            const next = [...analysis.userRoles];
                            next[idx] = { ...next[idx], name: e.target.value };
                            onChange({ ...analysis, userRoles: next });
                          }}
                          placeholder="Role name"
                          className={`${INPUT_CLS} font-semibold`}
                        />
                        <input
                          type="text"
                          value={role.responsibilities}
                          onChange={(e) => {
                            const next = [...analysis.userRoles];
                            next[idx] = { ...next[idx], responsibilities: e.target.value };
                            onChange({ ...analysis, userRoles: next });
                          }}
                          placeholder="What they do"
                          className={INPUT_CLS}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...analysis,
                              userRoles: analysis.userRoles.filter((_, i) => i !== idx),
                            })
                          }
                          className="rounded-lg p-2 text-[#8C93A0] hover:bg-red-50 hover:text-red-600"
                          aria-label="Remove role"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. RECOMMENDED TECH STACK (Clean cards, tap to see why or edit) */}
      <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-600/80 dark:bg-[#2A374C]">
        <AccordionHeader
          icon={Cpu}
          title="Recommended Tech Stack"
          subtitle="Tap any card to see why AI picked it or make a change"
          isOpen={openTech}
          onToggle={() => setOpenTech((v) => !v)}
          rightSlot={
            openTech ? (
              <button
                type="button"
                onClick={addRec}
                className="inline-flex items-center gap-1 rounded-xl border border-[#EBEAE6] bg-white px-3 py-1.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            ) : null
          }
        />

        {openTech && (
          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#EBEAE6] pt-4 sm:grid-cols-2 dark:border-slate-600/80">
            {analysis.recommendations.map((rec) => {
              const isExpanded = expandedTechId === rec.id;
              const isEditing = editingTechId === rec.id;

              return (
                <div
                  key={rec.id}
                  className={`rounded-xl border transition-colors ${
                    isExpanded
                      ? 'border-[#F7CE8A] bg-[#FFF8EB]/50 dark:border-amber-700/60 dark:bg-amber-900/25'
                      : 'border-[#EBEAE6] bg-[#F7F7F5] hover:bg-white dark:border-slate-500/75 dark:bg-slate-700/50'
                  } p-4`}
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={rec.layer}
                          onChange={(e) => updateRec(rec.id, { layer: e.target.value })}
                          placeholder="Layer"
                          className={INPUT_CLS}
                        />
                        <select
                          value={rec.essential}
                          onChange={(e) =>
                            updateRec(rec.id, {
                              essential: e.target.value === 'Optional' ? 'Optional' : 'Essential',
                            })
                          }
                          className={INPUT_CLS}
                        >
                          <option value="Essential">Essential</option>
                          <option value="Optional">Optional</option>
                        </select>
                      </div>
                      <input
                        type="text"
                        value={rec.technology}
                        onChange={(e) => updateRec(rec.id, { technology: e.target.value })}
                        placeholder="Technology name"
                        className={`${INPUT_CLS} font-semibold`}
                      />
                      <input
                        type="text"
                        value={rec.whySelected}
                        onChange={(e) => updateRec(rec.id, { whySelected: e.target.value })}
                        placeholder="Why it fits"
                        className={INPUT_CLS}
                      />
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => removeRec(rec.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTechId(null)}
                          className="rounded-xl bg-[#09192F] px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setExpandedTechId(isExpanded ? null : rec.id)}
                        className="flex w-full items-start justify-between gap-2 text-left"
                      >
                        <div className="min-w-0">
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#5B6472] dark:text-slate-400">
                            {rec.layer}
                          </span>
                          <h4 className="mt-0.5 text-sm font-bold text-[#09192F] dark:text-white">
                            {rec.technology || 'Not specified'}
                          </h4>
                        </div>
                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            rec.essential === 'Essential'
                              ? 'bg-[#E5F6E9] text-[#2B7A3E] dark:bg-emerald-900/40 dark:text-emerald-300'
                              : 'bg-[#FFF8EB] text-[#9A5B00] dark:bg-amber-900/40 dark:text-amber-200'
                          }`}
                        >
                          {rec.essential}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="mt-3 space-y-1.5 border-t border-[#EBEAE6] pt-3 text-xs text-[#5B6472] dark:border-slate-500/75 dark:text-slate-300">
                          <p>
                            <strong className="text-[#09192F] dark:text-white">Purpose:</strong>{' '}
                            {rec.purpose}
                          </p>
                          <p>
                            <strong className="text-[#09192F] dark:text-white">Why AI picked it:</strong>{' '}
                            {rec.whySelected}
                          </p>
                          {rec.simplerAlternative && (
                            <p>
                              <strong className="text-[#09192F] dark:text-white">Simpler option:</strong>{' '}
                              {rec.simplerAlternative}
                            </p>
                          )}
                          <div className="pt-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingTechId(rec.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#EBEAE6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Change</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. FEATURES & QUALITY GOALS (Collapsed by default) */}
      <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-600/80 dark:bg-[#2A374C]">
        <AccordionHeader
          icon={ListChecks}
          title="Detailed Requirements"
          subtitle={`${analysis.functionalRequirements.length} features · ${analysis.nonFunctionalRequirements.length} quality & speed goals`}
          isOpen={openReqs}
          onToggle={() => setOpenReqs((v) => !v)}
          rightSlot={
            openReqs ? (
              <button
                type="button"
                onClick={() => setEditReqs((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#EBEAE6] bg-white px-3 py-1.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200"
              >
                {editReqs ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#2B7A3E]" />
                    <span>Done</span>
                  </>
                ) : (
                  <>
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </>
                )}
              </button>
            ) : null
          }
        />

        {openReqs && (
          <div className="mt-5 space-y-5 border-t border-[#EBEAE6] pt-4 dark:border-slate-600/80">
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h4 className="text-xs font-bold text-[#09192F] dark:text-white">
                  What the app should do
                </h4>
                {editReqs && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...analysis,
                        functionalRequirements: [
                          ...analysis.functionalRequirements,
                          {
                            title: '',
                            description: 'The system shall ',
                            priority: 'Medium',
                            userRole: analysis.userRoles[0]?.name || 'All Users',
                            expectedResult: '',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#09192F] hover:text-[#F59E0B] dark:text-amber-300"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add</span>
                  </button>
                )}
              </div>

              <div className="divide-y divide-[#EBEAE6] rounded-xl border border-[#EBEAE6] dark:divide-slate-600/70 dark:border-slate-500/75">
                {analysis.functionalRequirements.map((fr, idx) => (
                  <div key={idx} className="p-3.5">
                    {editReqs ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={fr.title}
                            onChange={(e) => {
                              const next = [...analysis.functionalRequirements];
                              next[idx] = { ...next[idx], title: e.target.value };
                              onChange({ ...analysis, functionalRequirements: next });
                            }}
                            placeholder="Feature title"
                            className="h-9 min-w-[160px] flex-1 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 text-xs font-semibold text-[#09192F] focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
                          />
                          <select
                            value={fr.priority}
                            onChange={(e) => {
                              const next = [...analysis.functionalRequirements];
                              next[idx] = {
                                ...next[idx],
                                priority: e.target.value as PriorityLevel,
                              };
                              onChange({ ...analysis, functionalRequirements: next });
                            }}
                            className="h-9 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-2.5 text-xs text-[#09192F] dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
                          >
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...analysis,
                                functionalRequirements: analysis.functionalRequirements.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="rounded-lg p-1.5 text-[#8C93A0] hover:bg-red-50 hover:text-red-600"
                            aria-label="Remove requirement"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={fr.description}
                          onChange={(e) => {
                            const next = [...analysis.functionalRequirements];
                            next[idx] = { ...next[idx], description: e.target.value };
                            onChange({ ...analysis, functionalRequirements: next });
                          }}
                          className={TEXTAREA_CLS}
                        />
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h5 className="text-xs font-bold text-[#09192F] dark:text-white">
                            {fr.title}
                          </h5>
                          <p className="mt-0.5 text-xs text-[#5B6472] dark:text-slate-400">
                            {fr.description}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_STYLE[fr.priority]}`}
                        >
                          {fr.priority}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <h4 className="text-xs font-bold text-[#09192F] dark:text-white">
                  Quality, Speed & Security Goals
                </h4>
                {editReqs && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...analysis,
                        nonFunctionalRequirements: [
                          ...analysis.nonFunctionalRequirements,
                          { category: 'Performance', description: '', metric: '' },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#09192F] hover:text-[#F59E0B] dark:text-amber-300"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {analysis.nonFunctionalRequirements.map((nfr, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3 dark:border-slate-500/75 dark:bg-slate-700/50"
                  >
                    {editReqs ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={nfr.category}
                            onChange={(e) => {
                              const next = [...analysis.nonFunctionalRequirements];
                              next[idx] = { ...next[idx], category: e.target.value };
                              onChange({ ...analysis, nonFunctionalRequirements: next });
                            }}
                            placeholder="Category"
                            className={`${INPUT_CLS} font-semibold`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...analysis,
                                nonFunctionalRequirements: analysis.nonFunctionalRequirements.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="rounded-lg p-1.5 text-[#8C93A0] hover:bg-red-50 hover:text-red-600"
                            aria-label="Remove quality goal"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={nfr.description}
                          onChange={(e) => {
                            const next = [...analysis.nonFunctionalRequirements];
                            next[idx] = { ...next[idx], description: e.target.value };
                            onChange({ ...analysis, nonFunctionalRequirements: next });
                          }}
                          placeholder="Goal description"
                          className={INPUT_CLS}
                        />
                        <input
                          type="text"
                          value={nfr.metric}
                          onChange={(e) => {
                            const next = [...analysis.nonFunctionalRequirements];
                            next[idx] = { ...next[idx], metric: e.target.value };
                            onChange({ ...analysis, nonFunctionalRequirements: next });
                          }}
                          placeholder="Target metric"
                          className={INPUT_CLS}
                        />
                      </div>
                    ) : (
                      <>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#5B6472] dark:text-slate-400">
                          {nfr.category}
                        </span>
                        <p className="mt-1 text-xs text-[#09192F] dark:text-slate-200">
                          {nfr.description}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-[#2B7A3E] dark:text-emerald-300">
                          {nfr.metric}
                        </p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. EXTRA DETAILS (Optional, collapsed by default so beginners aren't overwhelmed) */}
      <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 dark:border-slate-600/80 dark:bg-[#2A374C]">
        <AccordionHeader
          icon={ShieldCheck}
          title="Architecture, Security & Extra Details"
          subtitle="Optional — already filled in and included in your final SRS"
          isOpen={openExtra}
          onToggle={() => setOpenExtra((v) => !v)}
          rightSlot={
            openExtra ? (
              <button
                type="button"
                onClick={() => setEditExtra((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#EBEAE6] bg-white px-3 py-1.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200"
              >
                {editExtra ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#2B7A3E]" />
                    <span>Done</span>
                  </>
                ) : (
                  <>
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </>
                )}
              </button>
            ) : null
          }
        />

        {openExtra && (
          <div className="mt-5 space-y-5 border-t border-[#EBEAE6] pt-4 dark:border-slate-600/80">
            {/* System Architecture */}
            <div className="rounded-xl bg-[#F7F7F5] p-4 dark:bg-slate-700/50">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#09192F] dark:text-white">
                  How the System Connects
                </span>
                <button
                  type="button"
                  disabled={regeneratingKey === 'systemArchitecture'}
                  onClick={() => onRegenerateField('systemArchitecture', 'System Architecture')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#EBEAE6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#09192F] hover:bg-[#F3F2EE] disabled:opacity-50 dark:border-slate-500/75 dark:bg-slate-700/80 dark:text-slate-200"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${regeneratingKey === 'systemArchitecture' ? 'animate-spin' : ''}`}
                  />
                  <span>Refresh</span>
                </button>
              </div>
              {editExtra ? (
                <textarea
                  rows={2}
                  value={analysis.systemArchitecture}
                  onChange={(e) => onChange({ ...analysis, systemArchitecture: e.target.value })}
                  className={TEXTAREA_CLS}
                />
              ) : (
                <p className="text-xs leading-relaxed text-[#5B6472] dark:text-slate-300">
                  {analysis.systemArchitecture}
                </p>
              )}
            </div>

            {/* Security Rules */}
            <div>
              <span className="text-xs font-bold text-[#09192F] dark:text-white">
                Security Rules
              </span>
              {editExtra ? (
                <div className="mt-2 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSecurity}
                      onChange={(e) => setNewSecurity(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addItem('securityRequirements', newSecurity, () => setNewSecurity(''));
                        }
                      }}
                      placeholder="Add security rule"
                      className={INPUT_CLS}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addItem('securityRequirements', newSecurity, () => setNewSecurity(''))
                      }
                      className="rounded-xl bg-[#09192F] px-3.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                    >
                      Add
                    </button>
                  </div>
                  {analysis.securityRequirements.map((s, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 rounded-lg bg-[#F7F7F5] px-3 py-1.5 text-xs dark:bg-slate-700/50">
                      <span>{s}</span>
                      <button
                        type="button"
                        onClick={() => removeItem('securityRequirements', i)}
                        className="text-[#8C93A0] hover:text-red-600"
                        aria-label="Remove security rule"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#5B6472] dark:text-slate-300">
                  {analysis.securityRequirements.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* Scope & Objectives */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="text-xs font-bold text-[#09192F] dark:text-white">In Scope</span>
                {editExtra ? (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newScopeIn}
                        onChange={(e) => setNewScopeIn(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addItem('scopeIncluded', newScopeIn, () => setNewScopeIn(''));
                          }
                        }}
                        placeholder="Add item"
                        className={INPUT_CLS}
                      />
                      <button
                        type="button"
                        onClick={() => addItem('scopeIncluded', newScopeIn, () => setNewScopeIn(''))}
                        className="rounded-xl bg-[#09192F] px-3 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                      >
                        Add
                      </button>
                    </div>
                    {analysis.scopeIncluded.map((item, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 rounded-lg bg-[#F2FBF4] px-2.5 py-1 text-xs dark:bg-emerald-900/25">
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => removeItem('scopeIncluded', i)}
                          className="text-[#8C93A0] hover:text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#5B6472] dark:text-slate-300">
                    {analysis.scopeIncluded.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <span className="text-xs font-bold text-[#09192F] dark:text-white">
                  Out of Scope
                </span>
                {editExtra ? (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newScopeOut}
                        onChange={(e) => setNewScopeOut(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addItem('scopeExcluded', newScopeOut, () => setNewScopeOut(''));
                          }
                        }}
                        placeholder="Add exclusion"
                        className={INPUT_CLS}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          addItem('scopeExcluded', newScopeOut, () => setNewScopeOut(''))
                        }
                        className="rounded-xl bg-[#09192F] px-3 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                      >
                        Add
                      </button>
                    </div>
                    {analysis.scopeExcluded.map((item, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 rounded-lg bg-[#F7F7F5] px-2.5 py-1 text-xs dark:bg-slate-700/50">
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => removeItem('scopeExcluded', i)}
                          className="text-[#8C93A0] hover:text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#5B6472] dark:text-slate-300">
                    {analysis.scopeExcluded.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Objectives & Future Ideas */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="text-xs font-bold text-[#09192F] dark:text-white">Objectives</span>
                {editExtra ? (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newObjective}
                        onChange={(e) => setNewObjective(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addItem('objectives', newObjective, () => setNewObjective(''));
                          }
                        }}
                        placeholder="Add objective"
                        className={INPUT_CLS}
                      />
                      <button
                        type="button"
                        onClick={() => addItem('objectives', newObjective, () => setNewObjective(''))}
                        className="rounded-xl bg-[#09192F] px-3 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                      >
                        Add
                      </button>
                    </div>
                    {analysis.objectives.map((item, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 rounded-lg bg-[#F7F7F5] px-2.5 py-1 text-xs dark:bg-slate-700/50">
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => removeItem('objectives', i)}
                          className="text-[#8C93A0] hover:text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#5B6472] dark:text-slate-300">
                    {analysis.objectives.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <span className="text-xs font-bold text-[#09192F] dark:text-white">
                  Future Enhancements
                </span>
                {editExtra ? (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newEnhancement}
                        onChange={(e) => setNewEnhancement(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addItem('futureEnhancements', newEnhancement, () =>
                              setNewEnhancement('')
                            );
                          }
                        }}
                        placeholder="Add idea"
                        className={INPUT_CLS}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          addItem('futureEnhancements', newEnhancement, () => setNewEnhancement(''))
                        }
                        className="rounded-xl bg-[#09192F] px-3 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#09192F]"
                      >
                        Add
                      </button>
                    </div>
                    {analysis.futureEnhancements.map((item, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 rounded-lg bg-[#F7F7F5] px-2.5 py-1 text-xs dark:bg-slate-700/50">
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => removeItem('futureEnhancements', i)}
                          className="text-[#8C93A0] hover:text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-[#5B6472] dark:text-slate-300">
                    {analysis.futureEnhancements.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Assumptions & Follow-up Questions */}
            {(analysis.assumptions.length > 0 || analysis.followUpQuestions.length > 0) && (
              <div className="grid grid-cols-1 gap-4 rounded-xl bg-[#F7F7F5] p-4 sm:grid-cols-2 dark:bg-slate-700/50">
                {analysis.assumptions.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold text-[#09192F] dark:text-white">
                      Assumptions
                    </span>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-300">
                      {analysis.assumptions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {analysis.followUpQuestions.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold text-[#09192F] dark:text-white">
                      Questions to Confirm Later
                    </span>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#5B6472] dark:text-slate-300">
                      {analysis.followUpQuestions.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-[#EBEAE6] bg-white p-4 sm:flex-row sm:items-center dark:border-slate-600/80 dark:bg-[#2A374C]">
        <button
          type="button"
          onClick={onBackToIdea}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#EBEAE6] bg-white px-4 py-2.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Idea</span>
        </button>
        <button
          type="button"
          onClick={onGenerateSRS}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#09192F] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
        >
          <span>Generate Complete SRS Document</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
