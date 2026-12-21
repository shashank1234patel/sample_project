import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2B7A3E] dark:text-emerald-400" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          ) : toast.type === 'warning' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#B45309] dark:text-amber-400" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#09192F] dark:text-amber-300" />
          );

        return (
          <div
            key={toast.id}
            className="flex items-start gap-3 rounded-2xl border border-[#EBEAE6] bg-white px-4 py-3 shadow-[0_10px_28px_rgba(9,25,47,0.08)] dark:border-slate-500/75 dark:bg-[#2A374C]"
          >
            <div className="mt-0.5">{icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#09192F] dark:text-slate-100">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[#5B6472] dark:text-slate-400">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-full p-0.5 text-[#8C93A0] hover:bg-[#F3F2EE] hover:text-[#09192F] dark:hover:bg-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
