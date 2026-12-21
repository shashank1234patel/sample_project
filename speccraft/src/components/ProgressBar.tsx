import { Check } from 'lucide-react';

interface ProgressBarProps {
  steps: string[];
  currentStep: number; // 0-indexed
  onStepClick?: (index: number) => void;
}

export function ProgressBar({ steps, currentStep, onStepClick }: ProgressBarProps) {
  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="inline-flex min-w-full items-center justify-between gap-1.5 rounded-2xl border border-[#EBEAE6] bg-white p-1.5 dark:border-slate-600/80 dark:bg-[#2A374C]">
        {steps.map((label, idx) => {
          const isComplete = idx < currentStep;
          const isActive = idx === currentStep;
          return (
            <button
              key={label}
              type="button"
              onClick={() => onStepClick?.(idx)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-left transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#FFF8EB] ring-1 ring-[#F7CE8A] dark:bg-amber-900/30 dark:ring-amber-700/60'
                  : 'hover:bg-[#F7F7F5] dark:hover:bg-slate-700/70'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold tabular-nums ${
                  isComplete
                    ? 'bg-[#E5F6E9] text-[#2B7A3E] dark:bg-emerald-900/50 dark:text-emerald-300'
                    : isActive
                    ? 'bg-[#F59E0B] text-white'
                    : 'bg-[#F3F2EE] text-[#5B6472] dark:bg-slate-700 dark:text-slate-400'
                }`}
              >
                {isComplete ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </span>
              <span
                className={`text-xs font-semibold ${
                  isActive
                    ? 'text-[#09192F] dark:text-amber-100'
                    : isComplete
                    ? 'text-[#09192F] dark:text-slate-200'
                    : 'text-[#5B6472] dark:text-slate-400'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
