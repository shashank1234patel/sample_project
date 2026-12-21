import {
  Copy,
  Download,
  Eye,
  FilePlus2,
  FileText,
  LayoutGrid,
  List,
  Search,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DashboardShell } from '../components/DashboardShell';
import { DocumentCard } from '../components/DocumentCard';
import { StatusText } from '../components/StatusText';
import { useApp } from '../context/AppContext';
import { exportDocumentToDOCX, exportDocumentToPDF } from '../services/exportService';
import type { DocumentStatus, SRSDocument } from '../types/srs';
import { formatShortDate } from '../utils/formatDate';

export default function MyDocuments() {
  const { documents, documentsLoading, documentsError, reloadDocuments, pendingLocalDocuments, importingDocuments, importLocalDocuments, settings, deleteDocument, duplicateDocument, recordExport, pushToast } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState<'All' | DocumentStatus>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'title'>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [docToDelete, setDocToDelete] = useState<SRSDocument | null>(null);

  useEffect(() => {
    const paramQ = searchParams.get('q');
    if (paramQ !== null) setQuery(paramQ);
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = documents.filter((doc) => {
      const matchesStatus = statusFilter === 'All' || doc.status === statusFilter;
      const matchesQ =
        !q ||
        doc.projectName.toLowerCase().includes(q) ||
        doc.title.toLowerCase().includes(q) ||
        doc.author.toLowerCase().includes(q);
      return matchesStatus && matchesQ;
    });

    if (sortOrder === 'oldest') {
      return [...list].sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime());
    }
    if (sortOrder === 'title') {
      return [...list].sort((a, b) => a.projectName.localeCompare(b.projectName));
    }
    return [...list].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [documents, query, sortOrder, statusFilter]);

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
        description: err instanceof Error ? err.message : 'Unable to export file.',
      });
    }
  };

  return (
    <DashboardShell
      title="Documents"
      actions={
        <Link
          to="/projects/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#09192F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] whitespace-nowrap dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          <span>New SRS</span>
        </Link>
      }
    >
      {!documentsLoading && !documentsError && pendingLocalDocuments > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EBEAE6] bg-white p-4 dark:border-slate-600/80 dark:bg-[#2A374C]">
          <p className="text-xs text-[#5B6472] dark:text-slate-300">
            {pendingLocalDocuments} browser-saved document(s) can be imported to Supabase. Local copies will remain in this browser.
          </p>
          <button type="button" disabled={importingDocuments} onClick={importLocalDocuments}
            className="rounded-xl bg-[#09192F] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-amber-500 dark:text-[#09192F]">
            {importingDocuments ? 'Importing...' : 'Import documents'}
          </button>
        </div>
      )}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#EBEAE6] bg-white p-1 dark:border-slate-600/80 dark:bg-[#2A374C]">
          {(['All', 'Draft', 'In Progress', 'Completed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                  : 'text-[#5B6472] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-52 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8C93A0]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              aria-label="Search saved documents"
              className="h-9 w-full rounded-xl border border-[#EBEAE6] bg-white pr-3 pl-9 text-xs text-[#09192F] focus:border-[#09192F]/35 focus:outline-none dark:border-slate-500/75 dark:bg-[#2A374C] dark:text-white"
            />
          </div>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest' | 'title')}
            aria-label="Sort documents"
            className="h-9 rounded-xl border border-[#EBEAE6] bg-white px-3 text-xs font-semibold text-[#09192F] focus:border-[#09192F]/35 focus:outline-none dark:border-slate-500/75 dark:bg-[#2A374C] dark:text-slate-200"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="title">A–Z</option>
          </select>

          <div className="flex items-center rounded-xl border border-[#EBEAE6] bg-white p-0.5 dark:border-slate-500/75 dark:bg-[#2A374C]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`rounded-lg p-1.5 ${
                viewMode === 'list'
                  ? 'bg-[#F3F2EE] text-[#09192F] dark:bg-slate-700 dark:text-white'
                  : 'text-[#8C93A0] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-lg p-1.5 ${
                viewMode === 'grid'
                  ? 'bg-[#F3F2EE] text-[#09192F] dark:bg-slate-700 dark:text-white'
                  : 'text-[#8C93A0] hover:text-[#09192F] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {documentsLoading || documentsError ? (
        <div role="status" className="rounded-2xl border border-dashed border-[#D7D5CE] bg-white px-6 py-14 text-center dark:border-slate-500/75 dark:bg-[#2A374C]">
          <p className="text-sm text-[#5B6472] dark:text-slate-300">{documentsError || 'Loading documents...'}</p>
          {documentsError && <button type="button" onClick={reloadDocuments} className="mt-3 text-xs font-semibold text-[#09192F] dark:text-amber-300">Retry</button>}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D7D5CE] bg-white px-6 py-14 text-center dark:border-slate-500/75 dark:bg-[#2A374C]">
          <p className="text-sm font-semibold text-[#09192F] dark:text-white">No documents found</p>
          <p className="mt-1 text-xs text-[#5B6472] dark:text-slate-400">
            Try clearing your filter or create a new SRS.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              onEdit={(d) => navigate(`/documents/${d.id}`)}
              onDownload={handleDownload}
              onDuplicate={(d) => duplicateDocument(d.id)}
              onDelete={(d) => setDocToDelete(d)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#EBEAE6] bg-white p-4 sm:p-5 dark:border-slate-600/80 dark:bg-[#2A374C]">
          <div className="space-y-2.5">
            {filtered.map((doc) => (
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
                      {doc.author} · Updated {formatShortDate(doc.updatedAt)} · v{doc.version}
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
                      onClick={() => duplicateDocument(doc.id)}
                      title="Duplicate"
                      aria-label={`Duplicate ${doc.projectName}`}
                      className="rounded-lg p-1.5 text-[#5B6472] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
                    >
                      <Copy className="h-4 w-4" />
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
        </div>
      )}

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
