import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FilePlus2,
  FileText,
  FolderKanban,
  LayoutTemplate,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DashboardShell } from '../components/DashboardShell';
import { StatCard } from '../components/StatCard';
import { StatusText } from '../components/StatusText';
import { useApp } from '../context/AppContext';
import { exportDocumentToDOCX, exportDocumentToPDF } from '../services/exportService';
import type { SRSDocument } from '../types/srs';
import { formatShortDate } from '../utils/formatDate';

export default function Dashboard() {
  const { user, projects, documents, documentsLoading, documentsError, reloadDocuments, settings, deleteDocument, recordExport, pushToast } = useApp();
  const navigate = useNavigate();
  const [docToDelete, setDocToDelete] = useState<SRSDocument | null>(null);

  const draftCount = documents.filter((d) => d.status === 'Draft').length;
  const completedCount = documents.filter((d) => d.status === 'Completed').length;

  const recentDocs = [...documents]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 6);

  const handleDownload = async (doc: SRSDocument) => {
    try {
      if (settings.defaultExportFormat === 'docx') {
        await exportDocumentToDOCX(doc);
        recordExport(doc, 'docx');
      } else {
        exportDocumentToPDF(doc);
        recordExport(doc, 'pdf');
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Unable to export document.',
      });
    }
  };

  const firstName = user?.name ? user.name.split(' ')[0] : '';

  return (
    <DashboardShell
      title={firstName ? `Welcome back, ${firstName}!` : 'Dashboard'}
    >
      {/* Minimal KPI row */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4" aria-label="Workspace overview">
        <StatCard label="Total Documents" value={documentsLoading || documentsError ? '—' : documents.length} icon={FileText} />
        <StatCard label="Projects" value={projects.length} icon={FolderKanban} />
        <StatCard label="Completed" value={documentsLoading || documentsError ? '—' : completedCount} icon={CheckCircle2} />
        <StatCard label="Drafts" value={documentsLoading || documentsError ? '—' : draftCount} icon={Clock} />
      </section>

      {/* Clean visual starter cards — descriptions reveal smoothly on hover or touch */}
      <section className="mt-6 grid grid-cols-1 items-start gap-4 sm:grid-cols-3" aria-label="Quick actions">
        <Link
          to="/projects/new"
          className="group flex flex-col overflow-hidden rounded-2xl border border-[#EBEAE6] bg-white p-2 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F7CE8A] hover:shadow-[0_10px_26px_rgba(9,25,47,0.06)] active:scale-[0.99] dark:border-slate-600/80 dark:bg-[#2A374C] dark:hover:border-amber-700/60"
        >
          <div className="flex h-28 items-center justify-center rounded-xl bg-[#FFF8EB] p-4 dark:bg-amber-900/25">
            <div className="w-full max-w-[160px] rounded-xl border border-[#F7CE8A]/80 bg-white p-3 shadow-xs transition-transform duration-300 group-hover:-translate-y-0.5 dark:border-amber-800/50 dark:bg-slate-700/80">
              <div className="flex items-center justify-between">
                <span className="h-2 w-12 rounded-full bg-[#09192F]/80 dark:bg-amber-400/80" />
                <FilePlus2 className="h-3.5 w-3.5 text-[#F59E0B]" />
              </div>
              <div className="mt-2.5 space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-[#FEF0D1] dark:bg-amber-900/50" />
                <div className="h-1.5 w-4/5 rounded-full bg-[#F3F2EE] dark:bg-slate-700" />
                <div className="h-1.5 w-3/5 rounded-full bg-[#F3F2EE] dark:bg-slate-700" />
              </div>
            </div>
          </div>
          <div className="px-2.5 pt-3 pb-1.5">
            <h2 className="text-sm font-semibold text-[#09192F] dark:text-white">Create New SRS</h2>
            <div className="grid grid-rows-[0fr] opacity-0 transition-all duration-300 ease-out group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-visible:grid-rows-[1fr] group-focus-visible:opacity-100 group-active:grid-rows-[1fr] group-active:opacity-100">
              <p className="overflow-hidden pt-1 text-xs leading-relaxed text-[#5B6472] dark:text-slate-400">
                Start a structured spec step by step.
              </p>
            </div>
          </div>
        </Link>

        <Link
          to="/templates"
          className="group flex flex-col overflow-hidden rounded-2xl border border-[#EBEAE6] bg-white p-2 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#D4ECD9] hover:shadow-[0_10px_26px_rgba(9,25,47,0.06)] active:scale-[0.99] dark:border-slate-600/80 dark:bg-[#2A374C] dark:hover:border-emerald-800/60"
        >
          <div className="flex h-28 items-center justify-center rounded-xl bg-[#F2FBF4] p-4 dark:bg-emerald-900/25">
            <div className="relative flex w-full max-w-[160px] flex-col items-center">
              <div className="h-11 w-[88%] rounded-xl border border-[#D4ECD9] bg-white/80 dark:border-emerald-700/60 dark:bg-slate-700/70" />
              <div className="-mt-7 w-full rounded-xl border border-[#D4ECD9] bg-white p-3 shadow-xs transition-transform duration-300 group-hover:-translate-y-0.5 dark:border-emerald-800/50 dark:bg-slate-700/80">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#E5F6E9] text-[#2B7A3E] dark:bg-emerald-900/40 dark:text-emerald-300">
                    <LayoutTemplate className="h-3 w-3" />
                  </span>
                  <span className="h-2 w-16 rounded-full bg-[#09192F]/75 dark:bg-slate-200/75" />
                </div>
                <div className="mt-2 h-1.5 w-3/4 rounded-full bg-[#E5F6E9] dark:bg-emerald-900/40" />
              </div>
            </div>
          </div>
          <div className="px-2.5 pt-3 pb-1.5">
            <h2 className="text-sm font-semibold text-[#09192F] dark:text-white">Use a Template</h2>
            <div className="grid grid-rows-[0fr] opacity-0 transition-all duration-300 ease-out group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-visible:grid-rows-[1fr] group-focus-visible:opacity-100 group-active:grid-rows-[1fr] group-active:opacity-100">
              <p className="overflow-hidden pt-1 text-xs leading-relaxed text-[#5B6472] dark:text-slate-400">
                Pick a ready-made software blueprint.
              </p>
            </div>
          </div>
        </Link>

        <Link
          to="/ai-assistant"
          className="group flex flex-col overflow-hidden rounded-2xl border border-[#EBEAE6] bg-white p-2 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#09192F]/25 hover:shadow-[0_10px_26px_rgba(9,25,47,0.06)] active:scale-[0.99] dark:border-slate-600/80 dark:bg-[#2A374C] dark:hover:border-slate-600"
        >
          <div className="flex h-28 flex-col items-center justify-center gap-2.5 rounded-xl bg-[#F3F2EE] p-4 dark:bg-slate-700/70">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#D97706] shadow-[0_6px_18px_rgba(245,158,11,0.35)] transition-transform duration-300 group-hover:scale-105">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div className="flex w-full max-w-[152px] items-center justify-between rounded-full border border-[#EBEAE6] bg-white px-3 py-1.5 shadow-xs dark:border-slate-500/75 dark:bg-slate-700/80">
              <span className="h-1.5 w-16 rounded-full bg-[#D7D5CE] dark:bg-slate-600" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#09192F] dark:bg-amber-400" />
            </div>
          </div>
          <div className="px-2.5 pt-3 pb-1.5">
            <h2 className="text-sm font-semibold text-[#09192F] dark:text-white">AI Assistant</h2>
            <div className="grid grid-rows-[0fr] opacity-0 transition-all duration-300 ease-out group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-visible:grid-rows-[1fr] group-focus-visible:opacity-100 group-active:grid-rows-[1fr] group-active:opacity-100">
              <p className="overflow-hidden pt-1 text-xs leading-relaxed text-[#5B6472] dark:text-slate-400">
                Turn rough ideas into clear requirements.
              </p>
            </div>
          </div>
        </Link>
      </section>

      {/* Recent Documents clean flat list */}
      <section className="mt-7 rounded-2xl border border-[#EBEAE6] bg-white p-5 sm:p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-[#09192F] dark:text-white">Recent Documents</h2>
          {documents.length > 0 && (
            <Link
              to="/documents"
              className="text-xs font-semibold text-[#5B6472] transition-colors hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white"
            >
              View all
            </Link>
          )}
        </div>

        {documentsLoading || documentsError ? (
          <div role="status" className="rounded-xl border border-dashed border-[#D7D5CE] px-6 py-8 text-center dark:border-slate-500/75">
            <p className="text-sm text-[#5B6472] dark:text-slate-300">{documentsError || 'Loading documents...'}</p>
            {documentsError && <button type="button" onClick={reloadDocuments} className="mt-3 text-xs font-semibold text-[#09192F] dark:text-amber-300">Retry</button>}
          </div>
        ) : recentDocs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D7D5CE] px-6 py-12 text-center dark:border-slate-500/75">
            <p className="text-sm font-semibold text-[#09192F] dark:text-slate-100">No documents yet</p>
            <p className="mt-1 text-xs text-[#5B6472] dark:text-slate-400">
              Start a new SRS or pick a template above.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#EBEAE6] px-4 py-3 transition-colors hover:border-[#D7D5CE] hover:bg-[#F7F7F5]/60 sm:flex-row sm:items-center dark:border-slate-600/80 dark:hover:border-slate-700 dark:hover:bg-slate-700/40"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/documents/${doc.id}`)}
                  className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF8EB] text-[#B45309] dark:bg-amber-900/40 dark:text-amber-300">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#09192F] dark:text-white">
                      {doc.projectName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#8C93A0] dark:text-slate-400">
                      Updated {formatShortDate(doc.updatedAt)} · v{doc.version}
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                  <StatusText status={doc.status} />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/documents/${doc.id}`)}
                      title="Open"
                      aria-label={`Open ${doc.projectName}`}
                      className="rounded-lg p-1.5 text-[#5B6472] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(doc)}
                      title="Download"
                      aria-label={`Download ${doc.projectName}`}
                      className="rounded-lg p-1.5 text-[#5B6472] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDocToDelete(doc)}
                      title="Delete"
                      aria-label={`Delete ${doc.projectName}`}
                      className="rounded-lg p-1.5 text-[#5B6472] transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-900/40 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(docToDelete)}
        title="Delete document?"
        description={`Remove "${docToDelete?.projectName || ''}" from your workspace.`}
        confirmLabel="Delete"
        onCancel={() => setDocToDelete(null)}
        onConfirm={() => {
          if (docToDelete) {
            deleteDocument(docToDelete.id);
            setDocToDelete(null);
          }
        }}
      />
    </DashboardShell>
  );
}
