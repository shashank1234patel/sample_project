import {
  AlertCircle,
  Loader2,
  PanelRightClose,
  Sparkles,
  X,
} from 'lucide-react';
import type { DocumentStatus, SRSDocument, SRSSection } from '../types/srs';
import { formatDateTime } from '../utils/formatDate';
import { StatusText } from './StatusText';

interface EditorToolsSidebarProps {
  doc: SRSDocument;
  activeSection: SRSSection | undefined;
  lastSaved: string;
  aiInstruction: string;
  aiBusy: boolean;
  hasLinkedProject: boolean;
  isOpenDesktop: boolean;
  isOpenMobile: boolean;
  onCloseDesktop: () => void;
  onCloseMobile: () => void;
  onChangeStatus: (status: DocumentStatus) => void;
  onChangeVersion: (version: string) => void;
  onChangeAiInstruction: (value: string) => void;
  onRewriteSection: () => void;
  onOpenRequirements: () => void;
}

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

function ToolsContent({
  doc,
  activeSection,
  lastSaved,
  aiInstruction,
  aiBusy,
  hasLinkedProject,
  onCollapse,
  collapseLabel,
  onChangeStatus,
  onChangeVersion,
  onChangeAiInstruction,
  onRewriteSection,
  onOpenRequirements,
}: Omit<EditorToolsSidebarProps, 'isOpenDesktop' | 'isOpenMobile' | 'onCloseDesktop' | 'onCloseMobile'> & {
  onCollapse: () => void;
  collapseLabel: string;
}) {
  const activeWords = activeSection ? countWords(activeSection.content) : 0;
  const totalWords = doc.sections.reduce((acc, s) => acc + countWords(s.content), 0);

  return (
    <div className="flex h-full flex-col bg-white dark:bg-[#2A374C]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#EBEAE6] px-4 py-3 dark:border-slate-600/80">
        <h2 className="text-xs font-bold tracking-tight text-[#09192F] dark:text-white">
          Document Tools
        </h2>
        <button
          type="button"
          onClick={onCollapse}
          title={collapseLabel}
          aria-label={collapseLabel}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5B6472] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
        >
          <PanelRightClose className="hidden h-4 w-4 lg:block" />
          <X className="h-4 w-4 lg:hidden" />
        </button>
      </div>

      {/* Scrollable tool cards */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {/* Status & Version */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#5B6472] dark:text-slate-300">Status</span>
            <StatusText status={doc.status} />
          </div>
          <select
            value={doc.status}
            onChange={(e) => onChangeStatus(e.target.value as DocumentStatus)}
            aria-label="Update document status"
            className="h-9 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 text-xs font-semibold text-[#09192F] focus:border-[#09192F]/40 focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-100"
          >
            <option value="Draft">Draft</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <div>
            <label htmlFor="doc-version-input" className="block text-xs font-medium text-[#5B6472] dark:text-slate-300">
              Version
            </label>
            <input
              id="doc-version-input"
              type="text"
              value={doc.version}
              onChange={(e) => onChangeVersion(e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 font-mono text-xs text-[#09192F] focus:border-[#09192F]/40 focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
            />
          </div>

          {/* Completion bar */}
          <div className="rounded-xl bg-[#F7F7F5] p-3 dark:bg-slate-700/60">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#5B6472] dark:text-slate-300">Completion</span>
              <span className="font-mono font-bold text-[#09192F] tabular-nums dark:text-white">
                {doc.completenessScore}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EBEAE6] dark:bg-slate-600">
              <div
                className="h-full rounded-full bg-[#2B7A3E] transition-all duration-300 dark:bg-emerald-400"
                style={{ width: `${Math.min(100, Math.max(0, doc.completenessScore))}%` }}
              />
            </div>
          </div>
        </div>

        {/* AI Rewrite */}
        <div className="border-t border-[#EBEAE6] pt-4 dark:border-slate-600/80">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
            <h3 className="text-xs font-bold text-[#09192F] dark:text-white">AI Rewrite</h3>
          </div>
          {activeSection && (
            <p className="mt-1 truncate text-[11px] text-[#5B6472] dark:text-slate-400">
              Editing: <span className="font-medium text-[#09192F] dark:text-slate-200">{activeSection.title}</span>
            </p>
          )}
          <textarea
            rows={3}
            value={aiInstruction}
            onChange={(e) => onChangeAiInstruction(e.target.value)}
            placeholder="e.g., Make this simpler and clearer"
            className="mt-2.5 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-2.5 text-xs text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white dark:placeholder:text-slate-400"
          />
          <button
            type="button"
            disabled={aiBusy || !activeSection}
            onClick={onRewriteSection}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#09192F] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] disabled:opacity-50 dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
          >
            {aiBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Rewrite Section</span>
          </button>
        </div>

        {/* Document Info */}
        <div className="border-t border-[#EBEAE6] pt-4 dark:border-slate-600/80">
          <h3 className="text-xs font-bold text-[#09192F] dark:text-white">Document Info</h3>
          <dl className="mt-2.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5B6472] dark:text-slate-400">Author</dt>
              <dd className="truncate font-medium text-[#09192F] dark:text-slate-200">
                {doc.author || '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5B6472] dark:text-slate-400">Sections</dt>
              <dd className="font-mono font-medium text-[#09192F] tabular-nums dark:text-slate-200">
                {doc.sections.length}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5B6472] dark:text-slate-400">Section words</dt>
              <dd className="font-mono font-medium text-[#09192F] tabular-nums dark:text-slate-200">
                {activeWords}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5B6472] dark:text-slate-400">Total words</dt>
              <dd className="font-mono font-medium text-[#09192F] tabular-nums dark:text-slate-200">
                {totalWords}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5B6472] dark:text-slate-400">Last saved</dt>
              <dd className="truncate font-medium text-[#09192F] dark:text-slate-200">
                {lastSaved ? formatDateTime(lastSaved) : '—'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Optional Notes / Warnings */}
        {doc.warnings.length > 0 && hasLinkedProject && (
          <div className="rounded-xl border border-[#F7CE8A] bg-[#FFF8EB] p-3.5 dark:border-amber-700/60 dark:bg-amber-900/30">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#9A5B00] dark:text-amber-200">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Notes</span>
            </div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] text-[#7A4A00] dark:text-amber-100/90">
              {doc.warnings.slice(0, 3).map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={onOpenRequirements}
              className="mt-2 text-[11px] font-semibold text-[#9A5B00] underline dark:text-amber-200"
            >
              Open requirements
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function EditorToolsSidebar(props: EditorToolsSidebarProps) {
  const {
    isOpenDesktop,
    isOpenMobile,
    onCloseDesktop,
    onCloseMobile,
    ...rest
  } = props;

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={`no-print hidden shrink-0 overflow-hidden border-l border-[#EBEAE6] transition-all duration-200 ease-out lg:block dark:border-slate-600/80 ${
          isOpenDesktop ? 'w-72 opacity-100' : 'w-0 border-l-0 opacity-0'
        }`}
      >
        <div className="h-full w-72">
          <ToolsContent
            {...rest}
            onCollapse={onCloseDesktop}
            collapseLabel="Collapse tools sidebar"
          />
        </div>
      </aside>

      {/* Mobile slide-out drawer */}
      <div
        className={`no-print fixed inset-0 z-50 lg:hidden ${
          isOpenMobile ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          onClick={onCloseMobile}
          className={`fixed inset-0 bg-[#09192F]/35 backdrop-blur-[1px] transition-opacity duration-200 ${
            isOpenMobile ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <aside
          className={`fixed inset-y-0 right-0 z-10 w-72 max-w-[85vw] border-l border-[#EBEAE6] shadow-xl transition-transform duration-200 ease-out dark:border-slate-600/80 ${
            isOpenMobile ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <ToolsContent
            {...rest}
            onCollapse={onCloseMobile}
            collapseLabel="Close tools drawer"
          />
        </aside>
      </div>
    </>
  );
}
