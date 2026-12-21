import { Copy, Download, FileText, Trash2 } from 'lucide-react';
import type { SRSDocument } from '../types/srs';
import { formatShortDate } from '../utils/formatDate';
import { StatusText } from './StatusText';

interface DocumentCardProps {
  document: SRSDocument;
  onEdit: (doc: SRSDocument) => void;
  onDownload: (doc: SRSDocument) => void;
  onDelete: (doc: SRSDocument) => void;
  onDuplicate?: (doc: SRSDocument) => void;
}

export function DocumentCard({
  document,
  onEdit,
  onDownload,
  onDelete,
  onDuplicate,
}: DocumentCardProps) {
  const iconTone =
    document.status === 'Completed'
      ? 'bg-[#E5F6E9] text-[#2B7A3E] dark:bg-emerald-900/50 dark:text-emerald-300'
      : document.status === 'In Progress'
      ? 'bg-[#FFF8EB] text-[#B45309] dark:bg-amber-900/40 dark:text-amber-300'
      : 'bg-[#F3F2EE] text-[#5B6472] dark:bg-slate-700 dark:text-slate-300';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#EBEAE6] bg-white p-5 transition-colors hover:border-[#D7D5CE] dark:border-slate-600/80 dark:bg-[#2A374C] dark:hover:border-slate-700">
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconTone}`}>
            <FileText className="h-4 w-4" />
          </span>
          <StatusText status={document.status} />
        </div>

        <button
          type="button"
          onClick={() => onEdit(document)}
          className="mt-3.5 block w-full text-left"
        >
          <h3 className="truncate text-sm font-semibold text-[#09192F] hover:text-[#B45309] dark:text-slate-50 dark:hover:text-amber-300">
            {document.projectName}
          </h3>
          <p className="mt-0.5 text-xs text-[#8C93A0] dark:text-slate-400">
            Updated {formatShortDate(document.updatedAt)} · v{document.version}
          </p>
        </button>

        <div className="mt-4 flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F3F2EE] dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-[#09192F] dark:bg-amber-400"
              style={{ width: `${Math.min(100, Math.max(4, document.completenessScore))}%` }}
            />
          </div>
          <span className="font-mono text-[11px] font-medium text-[#5B6472] tabular-nums dark:text-slate-400">
            {document.completenessScore}%
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EBEAE6] pt-3.5 dark:border-slate-600/80">
        <button
          type="button"
          onClick={() => onEdit(document)}
          className="inline-flex items-center rounded-xl bg-[#09192F] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] whitespace-nowrap dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
        >
          Open
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onDownload(document)}
            aria-label={`Download ${document.projectName}`}
            title="Download"
            className="rounded-lg p-1.5 text-[#5B6472] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
          >
            <Download className="h-4 w-4" />
          </button>
          {onDuplicate && (
            <button
              type="button"
              onClick={() => onDuplicate(document)}
              aria-label={`Duplicate ${document.projectName}`}
              title="Duplicate"
              className="rounded-lg p-1.5 text-[#5B6472] transition-colors hover:bg-[#F3F2EE] hover:text-[#09192F] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100"
            >
              <Copy className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(document)}
            aria-label={`Delete ${document.projectName}`}
            title="Delete"
            className="rounded-lg p-1.5 text-[#5B6472] transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-900/40 dark:hover:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
