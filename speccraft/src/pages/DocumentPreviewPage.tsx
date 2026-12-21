import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  Download,
  Eye,
  FilePenLine,
  Loader2,
  PanelLeftOpen,
  PanelRightOpen,
  Redo2,
  Save,
  Table as TableIcon,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EditorSectionSidebar } from '../components/EditorSectionSidebar';
import { EditorToolsSidebar } from '../components/EditorToolsSidebar';
import { useApp } from '../context/AppContext';
import { regenerateSectionWithAI } from '../services/aiService';
import { exportDocumentToDOCX, exportDocumentToPDF } from '../services/exportService';
import type { DocumentStatus, SRSDocument, SRSSection } from '../types/srs';
import { makeId } from '../utils/formatDate';

export default function DocumentPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, settings, fetchDocument, saveDocument, recordExport, pushToast } = useApp();
  const [doc, setDoc] = useState<SRSDocument | null>(null);
  const linkedProject = doc ? projects.find((p) => p.id === doc.projectId) || null : null;
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [history, setHistory] = useState<SRSDocument[]>([]);
  const [future, setFuture] = useState<SRSDocument[]>([]);
  const [mode, setMode] = useState<'preview' | 'edit'>('edit');
  const [selectedSectionId, setSelectedSectionId] = useState('');

  // Save state tracking
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const [lastSaved, setLastSaved] = useState('');
  const isDirtyRef = useRef(false);
  const revisionRef = useRef(0);
  const latestDocRef = useRef<SRSDocument | null>(null);
  const autoSaveRef = useRef(settings.autoSaveEnabled);
  latestDocRef.current = doc;
  autoSaveRef.current = settings.autoSaveEnabled;

  // Collapsible sidebars (desktop) + slide-out drawers (mobile)
  const [leftOpenDesktop, setLeftOpenDesktop] = useState(true);
  const [rightOpenDesktop, setRightOpenDesktop] = useState(true);
  const [leftOpenMobile, setLeftOpenMobile] = useState(false);
  const [rightOpenMobile, setRightOpenMobile] = useState(false);

  // AI & export states
  const [aiInstruction, setAiInstruction] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'docx' | null>(null);
  const [sectionToDelete, setSectionToDelete] = useState<SRSSection | null>(null);

  const mainScrollRef = useRef<HTMLDivElement | null>(null);

  // Fetch the selected document, including when opened by a direct link.
  useEffect(() => {
    let cancelled = false;
    setDoc(null);
    setLoading(true);
    setLoadError(null);
    setHistory([]);
    setFuture([]);
    setSaveState('saved');
    isDirtyRef.current = false;
    revisionRef.current += 1;
    if (id) {
      fetchDocument(id).then((saved) => {
        if (cancelled || !saved) return;
        const cloned = structuredClone(saved);
        setDoc(cloned);
        setSelectedSectionId(cloned.sections[0]?.id || '');
        setLastSaved(cloned.updatedAt);
      }).catch((error: unknown) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : 'Unable to load document.');
      }).finally(() => {
        if (!cancelled) setLoading(false);
      });
    } else {
      setLoading(false);
    }
    return () => {
      cancelled = true;
      if (autoSaveRef.current && isDirtyRef.current && latestDocRef.current && latestDocRef.current.id === id) {
        void saveDocument(latestDocRef.current);
      }
    };
  }, [id, loadAttempt, fetchDocument, saveDocument]);

  const persistDocument = useCallback(async (snapshot: SRSDocument, logActivity = false) => {
    const revision = revisionRef.current;
    setSaveState('saving');
    const saved = await saveDocument(snapshot, logActivity);
    if (revision === revisionRef.current) {
      setSaveState(saved ? 'saved' : 'dirty');
      isDirtyRef.current = !saved;
      if (saved) setLastSaved(new Date().toISOString());
    }
    return saved;
  }, [saveDocument]);

  // Debounced auto-save without losing edits on section switches
  useEffect(() => {
    if (!doc || !settings.autoSaveEnabled || !isDirtyRef.current) return;
    setSaveState('saving');
    const timer = window.setTimeout(() => {
      void persistDocument(doc);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [doc, settings.autoSaveEnabled, persistDocument]);

  // Ensure scroll top resets smoothly when switching active section
  useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedSectionId]);

  if (!doc) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5] p-6 dark:bg-[#1E293B]">
        <div className="max-w-sm rounded-2xl border border-dashed border-[#D7D5CE] bg-white p-10 text-center dark:border-slate-500/75 dark:bg-[#2A374C]">
          <p className="text-sm font-semibold text-[#09192F] dark:text-white">
            {loading ? 'Loading document...' : loadError ? 'Could not load document' : 'Document not found'}
          </p>
          <p className="mt-1 text-xs text-[#5B6472] dark:text-slate-400">
            {loadError || (loading ? 'Retrieving your saved document.' : 'Select a saved document from your library.')}
          </p>
          {loadError && (
            <button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}
              className="mt-4 text-xs font-semibold text-[#09192F] dark:text-amber-300">Retry</button>
          )}
          <Link
            to="/documents"
            className="mt-5 inline-flex rounded-xl bg-[#09192F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
          >
            Go to Documents
          </Link>
        </div>
      </div>
    );
  }

  const commitChange = (updater: (current: SRSDocument) => SRSDocument) => {
    revisionRef.current += 1;
    isDirtyRef.current = true;
    setSaveState(settings.autoSaveEnabled ? 'saving' : 'dirty');
    setHistory((h) => [...h.slice(-19), structuredClone(doc)]);
    setFuture([]);
    setDoc((curr) => (curr ? updater(curr) : curr));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    revisionRef.current += 1;
    setSaveState(settings.autoSaveEnabled ? 'saving' : 'dirty');
    isDirtyRef.current = true;
    setFuture((f) => [structuredClone(doc), ...f.slice(0, 19)]);
    setHistory((h) => h.slice(0, -1));
    setDoc(previous);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    revisionRef.current += 1;
    setSaveState(settings.autoSaveEnabled ? 'saving' : 'dirty');
    isDirtyRef.current = true;
    setHistory((h) => [...h.slice(-19), structuredClone(doc)]);
    setFuture((f) => f.slice(1));
    setDoc(next);
  };

  const renumberSections = (sections: SRSSection[]): SRSSection[] => {
    let counter = 1;
    return sections.map((sec) => {
      if (sec.title === 'Table of Contents') return { ...sec, number: '0' };
      return { ...sec, number: String(counter++) };
    });
  };

  const activeIndex = Math.max(
    0,
    doc.sections.findIndex((s) => s.id === selectedSectionId)
  );
  const activeSection = doc.sections[activeIndex] || doc.sections[0];
  const prevSection = activeIndex > 0 ? doc.sections[activeIndex - 1] : null;
  const nextSection = activeIndex < doc.sections.length - 1 ? doc.sections[activeIndex + 1] : null;

  const handleSelectSection = (sectionId: string) => {
    if (sectionId === selectedSectionId) return;
    if (isDirtyRef.current && doc) {
      void persistDocument(doc);
    }
    setSelectedSectionId(sectionId);
  };

  const updateSectionField = (sectionId: string, field: 'title' | 'content', value: string) => {
    commitChange((curr) => ({
      ...curr,
      sections: curr.sections.map((s) => (s.id === sectionId ? { ...s, [field]: value } : s)),
    }));
  };

  const addNewSection = () => {
    const newSec: SRSSection = {
      id: makeId('sec'),
      number: String(doc.sections.length + 1),
      title: 'New Section',
      content: '',
      tables: [],
      origin: 'confirmed',
    };
    commitChange((curr) => ({ ...curr, sections: renumberSections([...curr.sections, newSec]) }));
    setSelectedSectionId(newSec.id);
    setMode('edit');
    setLeftOpenMobile(false);
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= doc.sections.length) return;
    commitChange((curr) => {
      const copy = [...curr.sections];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...curr, sections: renumberSections(copy) };
    });
  };

  const removeSection = (sectionId: string) => {
    if (doc.sections.length <= 1) {
      setSectionToDelete(null);
      return;
    }
    const remaining = doc.sections.filter((s) => s.id !== sectionId);
    commitChange((curr) => ({
      ...curr,
      sections: renumberSections(curr.sections.filter((s) => s.id !== sectionId)),
    }));
    if (selectedSectionId === sectionId) {
      const nextFallback = remaining[Math.max(0, activeIndex - 1)] || remaining[0];
      setSelectedSectionId(nextFallback?.id || '');
    }
    setSectionToDelete(null);
  };

  const addTableToSection = (sectionId: string) => {
    commitChange((curr) => ({
      ...curr,
      sections: curr.sections.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              tables: [
                ...s.tables,
                {
                  id: makeId('tbl'),
                  caption: 'New Table',
                  headers: ['Item', 'Detail', 'Notes'],
                  rows: [
                    ['Row 1', 'Enter detail', ''],
                    ['Row 2', 'Enter detail', ''],
                  ],
                },
              ],
            }
          : s
      ),
    }));
  };

  const updateTableCell = (
    sectionId: string,
    tableId: string,
    rowIdx: number,
    colIdx: number,
    val: string
  ) => {
    commitChange((curr) => ({
      ...curr,
      sections: curr.sections.map((s) =>
        s.id !== sectionId
          ? s
          : {
              ...s,
              tables: s.tables.map((t) =>
                t.id !== tableId
                  ? t
                  : {
                      ...t,
                      rows: t.rows.map((r, ri) =>
                        ri !== rowIdx ? r : r.map((c, ci) => (ci === colIdx ? val : c))
                      ),
                    }
              ),
            }
      ),
    }));
  };

  const removeTableFromSection = (sectionId: string, tableId: string) => {
    commitChange((curr) => ({
      ...curr,
      sections: curr.sections.map((s) =>
        s.id === sectionId ? { ...s, tables: s.tables.filter((t) => t.id !== tableId) } : s
      ),
    }));
  };

  const handleRegenerateSection = async () => {
    if (!activeSection) return;
    setAiBusy(true);
    try {
      const res = await regenerateSectionWithAI(
        activeSection.title,
        activeSection.content,
        aiInstruction,
        linkedProject,
        settings.aiMode
      );
      commitChange((curr) => ({
        ...curr,
        sections: curr.sections.map((s) =>
          s.id === activeSection.id
            ? { ...s, content: res.content, origin: 'ai-suggested' }
            : s
        ),
      }));
      setAiInstruction('');
      pushToast({ type: 'success', title: `Updated "${activeSection.title}"` });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'AI update failed',
        description: err instanceof Error ? err.message : 'Try again.',
      });
    } finally {
      setAiBusy(false);
    }
  };

  const handleExportPDF = () => {
    setExporting('pdf');
    try {
      exportDocumentToPDF(doc);
      recordExport(doc, 'pdf');
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'PDF export failed',
        description: err instanceof Error ? err.message : '',
      });
    } finally {
      setExporting(null);
    }
  };

  const handleExportDOCX = async () => {
    setExporting('docx');
    try {
      await exportDocumentToDOCX(doc);
      recordExport(doc, 'docx');
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'DOCX export failed',
        description: err instanceof Error ? err.message : '',
      });
    } finally {
      setExporting(null);
    }
  };

  const handleManualSave = async () => {
    if (await persistDocument(doc, true)) pushToast({ type: 'success', title: 'Document saved' });
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F7F7F5] text-[#09192F] dark:bg-[#1E293B] dark:text-slate-100">
      {/* Minimal IDE / Notion-style Top Bar */}
      <header className="no-print z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#EBEAE6] bg-white px-3 sm:px-4 dark:border-slate-600/80 dark:bg-[#2A374C]">
        {/* Left controls: Back, Sections toggle, Title */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <Link
            to="/documents"
            title="Back to Documents"
            aria-label="Back to Documents"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#5B6472] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>

          {/* Toggle Left Sidebar */}
          <button
            type="button"
            onClick={() => setLeftOpenMobile(true)}
            title="Open sections"
            aria-label="Open sections"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#EBEAE6] bg-[#F7F7F5] text-[#09192F] lg:hidden dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-100"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
          {!leftOpenDesktop && (
            <button
              type="button"
              onClick={() => setLeftOpenDesktop(true)}
              title="Show sections sidebar"
              aria-label="Show sections sidebar"
              className="hidden h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#EBEAE6] bg-[#F7F7F5] px-2.5 text-xs font-semibold text-[#09192F] transition-colors hover:bg-[#F3F2EE] lg:inline-flex dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
            >
              <PanelLeftOpen className="h-3.5 w-3.5" />
              <span>Sections</span>
            </button>
          )}

          <div className="min-w-0 pl-1">
            <h1 className="truncate text-sm font-bold text-[#09192F] dark:text-white">
              {doc.projectName}
            </h1>
          </div>
        </div>

        {/* Right controls: Mode, Undo/Redo, Save, Exports, Tools toggle */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-0.5 dark:border-slate-500/75 dark:bg-slate-700">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                mode === 'edit'
                  ? 'bg-white text-[#09192F] shadow-xs dark:bg-[#2A374C] dark:text-amber-200'
                  : 'text-[#5B6472] hover:text-[#09192F] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <FilePenLine className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                mode === 'preview'
                  ? 'bg-white text-[#09192F] shadow-xs dark:bg-[#2A374C] dark:text-amber-200'
                  : 'text-[#5B6472] hover:text-[#09192F] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Preview</span>
            </button>
          </div>

          <button
            type="button"
            disabled={history.length === 0}
            onClick={handleUndo}
            title="Undo"
            aria-label="Undo"
            className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[#EBEAE6] bg-white text-[#09192F] transition-colors hover:bg-[#F3F2EE] disabled:opacity-35 sm:inline-flex dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Redo"
            aria-label="Redo"
            className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[#EBEAE6] bg-white text-[#09192F] transition-colors hover:bg-[#F3F2EE] disabled:opacity-35 sm:inline-flex dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleManualSave}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#EBEAE6] bg-white px-2.5 text-xs font-semibold text-[#09192F] transition-colors hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Save</span>
          </button>

          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleExportPDF}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#09192F] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] whitespace-nowrap sm:px-3 dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting === 'pdf' ? '...' : 'PDF'}</span>
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleExportDOCX}
            className="hidden h-8 items-center gap-1 rounded-lg border border-[#EBEAE6] bg-white px-2.5 text-xs font-semibold text-[#09192F] transition-colors hover:bg-[#F3F2EE] whitespace-nowrap sm:inline-flex dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting === 'docx' ? '...' : 'DOCX'}</span>
          </button>

          {/* Toggle Right Tools Sidebar */}
          <button
            type="button"
            onClick={() => setRightOpenMobile(true)}
            title="Open document tools"
            aria-label="Open document tools"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#EBEAE6] bg-[#F7F7F5] text-[#09192F] lg:hidden dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-100"
          >
            <PanelRightOpen className="h-4 w-4" />
          </button>
          {!rightOpenDesktop && (
            <button
              type="button"
              onClick={() => setRightOpenDesktop(true)}
              title="Show document tools"
              aria-label="Show document tools"
              className="hidden h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#EBEAE6] bg-[#F7F7F5] px-2.5 text-xs font-semibold text-[#09192F] transition-colors hover:bg-[#F3F2EE] lg:inline-flex dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
            >
              <PanelRightOpen className="h-3.5 w-3.5" />
              <span>Tools</span>
            </button>
          )}
        </div>
      </header>

      {/* Main 3-Pane Focus Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT SIDEBAR: Section Navigation */}
        <EditorSectionSidebar
          sections={doc.sections}
          selectedSectionId={activeSection?.id || ''}
          isOpenDesktop={leftOpenDesktop}
          isOpenMobile={leftOpenMobile}
          onCloseDesktop={() => setLeftOpenDesktop(false)}
          onCloseMobile={() => setLeftOpenMobile(false)}
          onSelectSection={handleSelectSection}
          onAddSection={addNewSection}
          onRenameSection={(secId, newTitle) => updateSectionField(secId, 'title', newTitle)}
          onMoveSection={moveSection}
          onDeleteSection={(sec) => setSectionToDelete(sec)}
        />

        {/* CENTER WORKSPACE: ONLY the selected section */}
        <main
          ref={mainScrollRef}
          className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8 lg:px-12"
        >
          {activeSection && (
            <div
              key={`${activeSection.id}-${mode}`}
              className="sc-section-enter mx-auto flex min-h-full max-w-3xl flex-col xl:max-w-4xl"
            >
              {/* Clean Paper Surface */}
              <div className="flex-1 rounded-2xl border border-[#EBEAE6] bg-white p-6 sm:p-10 dark:border-slate-600/80 dark:bg-[#2A374C]">
                {/* Quiet Meta Row: Position, Save Status, Delete */}
                <div className="mb-6 flex items-center justify-between gap-3 border-b border-[#EBEAE6] pb-4 dark:border-slate-600/80">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="font-mono font-semibold text-[#5B6472] tabular-nums dark:text-slate-300">
                      Section {activeIndex + 1} of {doc.sections.length}
                    </span>
                    <span className="text-[#EBEAE6] dark:text-slate-500">·</span>
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        saveState === 'saved'
                          ? 'text-[#2B7A3E] dark:text-emerald-300'
                          : saveState === 'saving'
                          ? 'text-[#9A5B00] dark:text-amber-300'
                          : 'text-[#5B6472] dark:text-slate-300'
                      }`}
                    >
                      {saveState === 'saved' && <Check className="h-3.5 w-3.5" />}
                      {saveState === 'saving' && <Loader2 className="h-3 w-3 animate-spin" />}
                      <span>
                        {saveState === 'saved'
                          ? 'Saved'
                          : saveState === 'saving'
                          ? 'Saving...'
                          : 'Unsaved changes'}
                      </span>
                    </span>
                  </div>

                  {doc.sections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSectionToDelete(activeSection)}
                      title="Delete section"
                      aria-label="Delete section"
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#5B6472] transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-300 dark:hover:bg-red-900/40 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Delete Section</span>
                    </button>
                  )}
                </div>

                {/* Selected Section Content (Single Section ONLY) */}
                {mode === 'edit' ? (
                  <>
                    <input
                      type="text"
                      value={activeSection.title}
                      onChange={(e) => updateSectionField(activeSection.id, 'title', e.target.value)}
                      aria-label="Section title"
                      placeholder="Section title"
                      className="w-full rounded-lg border border-transparent bg-transparent px-1 py-1 font-display text-2xl font-bold tracking-tight text-[#09192F] placeholder:text-[#8C93A0] hover:border-[#EBEAE6] focus:border-[#EBEAE6] focus:bg-[#F7F7F5]/60 focus:outline-none sm:text-3xl dark:text-white dark:placeholder:text-slate-400 dark:hover:border-slate-600 dark:focus:border-slate-500 dark:focus:bg-slate-700/40"
                    />

                    <textarea
                      rows={14}
                      value={activeSection.content}
                      onChange={(e) => updateSectionField(activeSection.id, 'content', e.target.value)}
                      aria-label="Section content"
                      placeholder="Write this section clearly in plain language..."
                      className="mt-4 min-h-[320px] w-full resize-y rounded-xl border border-[#EBEAE6] bg-[#F7F7F5]/60 p-4 text-[15px] leading-relaxed text-[#09192F] placeholder:text-[#8C93A0] focus:border-[#09192F]/25 focus:bg-white focus:outline-none dark:border-slate-600/80 dark:bg-slate-700/40 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-slate-400 dark:focus:bg-slate-700/70"
                    />

                    {/* Tables belonging ONLY to the selected section */}
                    {activeSection.tables.length > 0 && (
                      <div className="mt-6 space-y-4">
                        {activeSection.tables.map((tbl) => (
                          <div
                            key={tbl.id}
                            className="overflow-x-auto rounded-xl border border-[#EBEAE6] dark:border-slate-500/75"
                          >
                            <div className="flex items-center justify-between border-b border-[#EBEAE6] bg-[#F7F7F5] px-3.5 py-2 dark:border-slate-500/75 dark:bg-slate-700">
                              <span className="text-xs font-semibold text-[#09192F] dark:text-slate-100">
                                {tbl.caption}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeTableFromSection(activeSection.id, tbl.id)}
                                aria-label="Remove table"
                                className="rounded p-1 text-[#8C93A0] hover:text-red-600 dark:text-slate-400 dark:hover:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="border-b border-[#EBEAE6] bg-white dark:border-slate-500/75 dark:bg-[#2A374C]">
                                  {tbl.headers.map((h) => (
                                    <th
                                      key={h}
                                      className="px-3 py-2 font-semibold text-[#5B6472] dark:text-slate-300"
                                    >
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EBEAE6] dark:divide-slate-600/70">
                                {tbl.rows.map((row, ri) => (
                                  <tr key={ri}>
                                    {row.map((cell, ci) => (
                                      <td key={ci} className="p-1.5 align-top">
                                        <textarea
                                          rows={2}
                                          value={cell}
                                          onChange={(e) =>
                                            updateTableCell(
                                              activeSection.id,
                                              tbl.id,
                                              ri,
                                              ci,
                                              e.target.value
                                            )
                                          }
                                          className="w-full min-w-[110px] rounded-lg border border-transparent bg-transparent p-1.5 text-xs text-[#09192F] hover:border-[#EBEAE6] focus:border-[#09192F]/30 focus:bg-white focus:outline-none dark:text-slate-200 dark:hover:border-slate-500 dark:focus:bg-slate-700"
                                        />
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-5">
                      <button
                        type="button"
                        onClick={() => addTableToSection(activeSection.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 py-2 text-xs font-medium text-[#09192F] transition-colors hover:bg-[#F3F2EE] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
                      >
                        <TableIcon className="h-3.5 w-3.5" />
                        <span>Add Table</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <article>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-[#09192F] sm:text-3xl dark:text-white">
                      {activeSection.number === '0'
                        ? activeSection.title
                        : `${activeSection.number}. ${activeSection.title}`}
                    </h2>
                    <div className="mt-5 text-[15px] leading-relaxed whitespace-pre-wrap text-[#334155] dark:text-slate-200">
                      {activeSection.content || 'This section has no content yet.'}
                    </div>

                    {activeSection.tables.map((tbl) => (
                      <div key={tbl.id} className="mt-6 overflow-x-auto">
                        <p className="mb-2 text-xs font-semibold text-[#09192F] dark:text-amber-300">
                          {tbl.caption}
                        </p>
                        <table className="w-full border-collapse border border-[#EBEAE6] text-left text-xs dark:border-slate-500/75">
                          <thead>
                            <tr className="bg-[#F7F7F5] dark:bg-slate-700">
                              {tbl.headers.map((h) => (
                                <th
                                  key={h}
                                  className="border border-[#EBEAE6] px-3 py-2 font-semibold text-[#09192F] dark:border-slate-500/75 dark:text-white"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {tbl.rows.map((row, ri) => (
                              <tr key={ri}>
                                {row.map((cell, ci) => (
                                  <td
                                    key={ci}
                                    className="border border-[#EBEAE6] px-3 py-2 align-top text-[#4B5563] dark:border-slate-500/75 dark:text-slate-200"
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </article>
                )}
              </div>

              {/* Previous / Next Section Navigation */}
              <div className="no-print mt-5 flex items-center justify-between gap-3 pb-4">
                <button
                  type="button"
                  disabled={!prevSection}
                  onClick={() => prevSection && handleSelectSection(prevSection.id)}
                  className="flex min-w-0 max-w-[48%] items-center gap-2 rounded-xl border border-[#EBEAE6] bg-white px-4 py-3 text-left transition-colors hover:bg-[#F3F2EE] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600/80 dark:bg-[#2A374C] dark:hover:bg-slate-700"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0 text-[#5B6472] dark:text-slate-300" />
                  <span className="min-w-0">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#8C93A0] dark:text-slate-400">
                      Previous Section
                    </span>
                    <span className="block truncate text-xs font-semibold text-[#09192F] dark:text-white">
                      {prevSection ? prevSection.title : 'Start of document'}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!nextSection}
                  onClick={() => nextSection && handleSelectSection(nextSection.id)}
                  className="flex min-w-0 max-w-[48%] items-center gap-2 rounded-xl border border-[#EBEAE6] bg-white px-4 py-3 text-right transition-colors hover:bg-[#F3F2EE] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600/80 dark:bg-[#2A374C] dark:hover:bg-slate-700"
                >
                  <span className="min-w-0">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#8C93A0] dark:text-slate-400">
                      Next Section
                    </span>
                    <span className="block truncate text-xs font-semibold text-[#09192F] dark:text-white">
                      {nextSection ? nextSection.title : 'End of document'}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#5B6472] dark:text-slate-300" />
                </button>
              </div>
            </div>
          )}
        </main>

        {/* RIGHT SIDEBAR: Collapsible Document Tools */}
        <EditorToolsSidebar
          doc={doc}
          activeSection={activeSection}
          lastSaved={lastSaved}
          aiInstruction={aiInstruction}
          aiBusy={aiBusy}
          hasLinkedProject={Boolean(linkedProject)}
          isOpenDesktop={rightOpenDesktop}
          isOpenMobile={rightOpenMobile}
          onCloseDesktop={() => setRightOpenDesktop(false)}
          onCloseMobile={() => setRightOpenMobile(false)}
          onChangeStatus={(status: DocumentStatus) => commitChange((curr) => ({ ...curr, status }))}
          onChangeVersion={(version: string) => commitChange((curr) => ({ ...curr, version }))}
          onChangeAiInstruction={setAiInstruction}
          onRewriteSection={handleRegenerateSection}
          onOpenRequirements={() => {
            if (linkedProject) {
              navigate(`/requirements?projectId=${encodeURIComponent(linkedProject.id)}`);
            }
          }}
        />
      </div>

      <ConfirmDialog
        open={Boolean(sectionToDelete)}
        title="Delete section?"
        description={`Remove "${sectionToDelete?.title || ''}"? You can undo this.`}
        confirmLabel="Remove"
        onCancel={() => setSectionToDelete(null)}
        onConfirm={() => {
          if (sectionToDelete) removeSection(sectionToDelete.id);
        }}
      />
    </div>
  );
}
