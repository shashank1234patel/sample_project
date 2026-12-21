import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Cpu,
  Database,
  FileText,
  Globe,
  Layers,
  ListChecks,
  PanelLeftClose,
  Pencil,
  Plus,
  Rocket,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { SRSSection } from '../types/srs';

interface EditorSectionSidebarProps {
  sections: SRSSection[];
  selectedSectionId: string;
  isOpenDesktop: boolean;
  isOpenMobile: boolean;
  onCloseDesktop: () => void;
  onCloseMobile: () => void;
  onSelectSection: (sectionId: string) => void;
  onAddSection: () => void;
  onRenameSection: (sectionId: string, newTitle: string) => void;
  onMoveSection: (index: number, dir: -1 | 1) => void;
  onDeleteSection: (section: SRSSection) => void;
}

export function getSectionIcon(title: string) {
  const lower = title.toLowerCase();
  if (lower.includes('table of contents') || lower.includes('introduction') || lower.includes('overview')) {
    return BookOpen;
  }
  if (lower.includes('user') || lower.includes('role') || lower.includes('stakeholder')) {
    return Users;
  }
  if (lower.includes('security') || lower.includes('auth')) {
    return ShieldCheck;
  }
  if (lower.includes('database') || lower.includes('data')) {
    return Database;
  }
  if (lower.includes('api') || lower.includes('interface') || lower.includes('integration')) {
    return Globe;
  }
  if (lower.includes('functional') || lower.includes('feature') || lower.includes('scope')) {
    return ListChecks;
  }
  if (lower.includes('tech') || lower.includes('stack') || lower.includes('backend') || lower.includes('frontend')) {
    return Cpu;
  }
  if (lower.includes('architecture') || lower.includes('system') || lower.includes('overall') || lower.includes('description')) {
    return Layers;
  }
  if (lower.includes('deploy') || lower.includes('hosting') || lower.includes('hardware')) {
    return Rocket;
  }
  if (lower.includes('future') || lower.includes('enhancement') || lower.includes('assumption')) {
    return Sparkles;
  }
  return FileText;
}

function SidebarContent({
  sections,
  selectedSectionId,
  onSelectSection,
  onAddSection,
  onRenameSection,
  onMoveSection,
  onDeleteSection,
  onCollapse,
  collapseLabel,
}: {
  sections: SRSSection[];
  selectedSectionId: string;
  onSelectSection: (sectionId: string) => void;
  onAddSection: () => void;
  onRenameSection: (sectionId: string, newTitle: string) => void;
  onMoveSection: (index: number, dir: -1 | 1) => void;
  onDeleteSection: (section: SRSSection) => void;
  onCollapse: () => void;
  collapseLabel: string;
}) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const startRename = (sec: SRSSection) => {
    setRenamingId(sec.id);
    setRenameValue(sec.title);
  };

  const commitRename = () => {
    if (renamingId && renameValue.trim()) {
      onRenameSection(renamingId, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue('');
  };

  return (
    <div className="flex h-full flex-col bg-white dark:bg-[#2A374C]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#EBEAE6] px-4 py-3 dark:border-slate-600/80">
        <div className="min-w-0">
          <h2 className="text-xs font-bold tracking-tight text-[#09192F] dark:text-white">
            Sections
            <span className="ml-1.5 font-mono text-[11px] font-medium text-[#8C93A0] tabular-nums dark:text-slate-400">
              {sections.length}
            </span>
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onAddSection}
            title="Add section"
            aria-label="Add section"
            className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#FFF8EB] px-2 text-[11px] font-semibold text-[#9A5B00] ring-1 ring-[#F7CE8A] transition-colors hover:bg-[#FEEFC9] dark:bg-amber-900/35 dark:text-amber-200 dark:ring-amber-700/60 dark:hover:bg-amber-900/50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
          <button
            type="button"
            onClick={onCollapse}
            title={collapseLabel}
            aria-label={collapseLabel}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5B6472] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <PanelLeftClose className="h-4 w-4 hidden lg:block" />
            <X className="h-4 w-4 lg:hidden" />
          </button>
        </div>
      </div>

      {/* Scrollable section list */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3" aria-label="Document sections">
        {sections.map((sec, idx) => {
          const isSelected = sec.id === selectedSectionId;
          const isRenaming = renamingId === sec.id;
          const Icon = getSectionIcon(sec.title);

          return (
            <div
              key={sec.id}
              className={`sc-item-in group relative flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs transition-all duration-200 ${
                isSelected
                  ? 'bg-[#FFF8EB] font-semibold text-[#09192F] ring-1 ring-[#F7CE8A] dark:bg-amber-900/35 dark:text-amber-100 dark:ring-amber-700/60'
                  : 'text-[#5B6472] hover:bg-[#F7F7F5] hover:text-[#09192F] dark:text-slate-300 dark:hover:bg-slate-700/70 dark:hover:text-white'
              }`}
            >
              {/* Active left accent bar */}
              <span
                className={`absolute top-1.5 bottom-1.5 left-0.5 w-0.5 rounded-full transition-all duration-200 ${
                  isSelected ? 'bg-[#F59E0B] opacity-100' : 'opacity-0'
                }`}
              />

              {isRenaming ? (
                <div className="flex flex-1 items-center gap-1">
                  <input
                    type="text"
                    autoFocus
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename();
                      if (e.key === 'Escape') {
                        setRenamingId(null);
                        setRenameValue('');
                      }
                    }}
                    onBlur={commitRename}
                    className="h-7 flex-1 rounded-lg border border-[#F7CE8A] bg-white px-2 text-xs font-medium text-[#09192F] focus:outline-none dark:border-amber-600 dark:bg-slate-700 dark:text-white"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={commitRename}
                    aria-label="Save section name"
                    className="rounded-md p-1 text-[#2B7A3E] hover:bg-[#F2FBF4] dark:text-emerald-300"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onSelectSection(sec.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                        isSelected
                          ? 'text-[#F59E0B]'
                          : 'text-[#8C93A0] group-hover:text-[#09192F] dark:text-slate-400 dark:group-hover:text-slate-200'
                      }`}
                    />
                    {sec.number !== '0' && (
                      <span className="shrink-0 font-mono text-[10px] opacity-60 tabular-nums">
                        {sec.number}.
                      </span>
                    )}
                    <span className="truncate">{sec.title}</span>
                  </button>

                  {/* Hover / active quick actions */}
                  <div
                    className={`flex shrink-0 items-center gap-0.5 transition-opacity duration-150 ${
                      isSelected ? 'opacity-90' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => startRename(sec)}
                      title="Rename"
                      aria-label={`Rename ${sec.title}`}
                      className="rounded p-1 hover:bg-black/5 hover:text-[#09192F] dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveSection(idx, -1)}
                      title="Move up"
                      aria-label={`Move ${sec.title} up`}
                      className="rounded p-1 hover:bg-black/5 hover:text-[#09192F] disabled:opacity-25 dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => onMoveSection(idx, 1)}
                      title="Move down"
                      aria-label={`Move ${sec.title} down`}
                      className="rounded p-1 hover:bg-black/5 hover:text-[#09192F] disabled:opacity-25 dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    {sections.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteSection(sec)}
                        title="Delete"
                        aria-label={`Delete ${sec.title}`}
                        className="rounded p-1 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/40 dark:hover:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}

export function EditorSectionSidebar(props: EditorSectionSidebarProps) {
  const {
    isOpenDesktop,
    isOpenMobile,
    onCloseDesktop,
    onCloseMobile,
    onSelectSection,
    ...rest
  } = props;

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={`no-print hidden shrink-0 overflow-hidden border-r border-[#EBEAE6] transition-all duration-200 ease-out lg:block dark:border-slate-600/80 ${
          isOpenDesktop ? 'w-72 opacity-100' : 'w-0 border-r-0 opacity-0'
        }`}
      >
        <div className="h-full w-72">
          <SidebarContent
            {...rest}
            onSelectSection={onSelectSection}
            onCollapse={onCloseDesktop}
            collapseLabel="Collapse sections sidebar"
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
          className={`fixed inset-y-0 left-0 z-10 w-72 max-w-[85vw] border-r border-[#EBEAE6] shadow-xl transition-transform duration-200 ease-out dark:border-slate-600/80 ${
            isOpenMobile ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <SidebarContent
            {...rest}
            onSelectSection={(id) => {
              onSelectSection(id);
              onCloseMobile();
            }}
            onCollapse={onCloseMobile}
            collapseLabel="Close sections drawer"
          />
        </aside>
      </div>
    </>
  );
}
