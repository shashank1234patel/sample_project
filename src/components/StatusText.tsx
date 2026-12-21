import { CheckCircle2, Clock, FileEdit } from 'lucide-react';
import type { DocumentStatus } from '../types/srs';

export function StatusText({ status }: { status: DocumentStatus }) {
  if (status === 'Completed') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E5F6E9] px-2.5 py-0.5 text-[11px] font-semibold text-[#2B7A3E] dark:bg-emerald-900/40 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3 shrink-0" />
        <span>Completed</span>
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF8EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309] ring-1 ring-[#F7CE8A]/70 dark:bg-amber-900/40 dark:text-amber-300 dark:ring-amber-800/60">
        <Clock className="h-3 w-3 shrink-0" />
        <span>In Progress</span>
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F3F2EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#5B6472] dark:bg-slate-700 dark:text-slate-300">
      <FileEdit className="h-3 w-3 shrink-0" />
      <span>Draft</span>
    </span>
  );
}
