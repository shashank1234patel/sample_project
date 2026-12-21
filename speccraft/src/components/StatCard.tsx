import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: number | string;
  detail?: string;
  icon?: LucideIcon;
}

export function StatCard({ label, value, detail, icon: Icon }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-[#EBEAE6] bg-white px-5 py-4 transition-colors hover:border-[#D7D5CE] dark:border-slate-600/80 dark:bg-[#2A374C] dark:hover:border-slate-700">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[#5B6472] dark:text-slate-400">{label}</p>
        {Icon && <Icon className="h-4 w-4 shrink-0 text-[#8C93A0] dark:text-slate-400" />}
      </div>
      <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#09192F] tabular-nums sm:text-[28px] dark:text-slate-50">
        {value}
      </p>
      {detail && <p className="mt-1 text-xs text-[#8C93A0] dark:text-slate-400">{detail}</p>}
    </div>
  );
}
