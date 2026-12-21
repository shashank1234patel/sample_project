import { RotateCcw, Save } from 'lucide-react';
import React, { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DashboardShell } from '../components/DashboardShell';
import { useApp } from '../context/AppContext';
import type { ExportFormat } from '../types/srs';

const INPUT_CLS =
  'mt-1.5 h-10 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] focus:border-[#09192F]/35 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white';

export default function Settings() {
  const {
    user,
    settings,
    serverAIConfigured,
    updateProfile,
    setTheme,
    updateSettings,
    resetDemoWorkspace,
    pushToast,
  } = useApp();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [role, setRole] = useState(user?.role || '');
  const [organization, setOrganization] = useState(user?.organization || '');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      pushToast({ type: 'error', title: 'Name is required.' });
      return;
    }
    updateProfile({
      name: name.trim(),
      email: email.trim(),
      role: role.trim(),
      organization: organization.trim(),
    });
  };

  return (
    <DashboardShell title="Settings">
      <div className="space-y-4">
        <form
          id="profile"
          onSubmit={handleSaveProfile}
          className="scroll-mt-20 rounded-2xl border border-[#EBEAE6] bg-white p-6 dark:border-slate-600/80 dark:bg-[#2A374C]"
        >
          <h2 className="text-sm font-bold text-[#09192F] dark:text-white">Profile</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="block text-xs font-semibold text-[#5B6472] dark:text-slate-300">
                Name
              </label>
              <input id="set-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className={INPUT_CLS} />
            </div>
            <div>
              <label htmlFor="set-email" className="block text-xs font-semibold text-[#5B6472] dark:text-slate-300">
                Email
              </label>
              <input id="set-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT_CLS} />
            </div>
            <div>
              <label htmlFor="set-role" className="block text-xs font-semibold text-[#5B6472] dark:text-slate-300">
                Role
              </label>
              <input id="set-role" type="text" value={role} onChange={(e) => setRole(e.target.value)} className={INPUT_CLS} />
            </div>
            <div>
              <label htmlFor="set-org" className="block text-xs font-semibold text-[#5B6472] dark:text-slate-300">
                Organization
              </label>
              <input id="set-org" type="text" value={organization} onChange={(e) => setOrganization(e.target.value)} className={INPUT_CLS} />
            </div>
          </div>

          <button
            type="submit"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#09192F] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Changes</span>
          </button>
        </form>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#EBEAE6] bg-white p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
            <h2 className="text-sm font-bold text-[#09192F] dark:text-white">Appearance</h2>
            <div className="mt-4 flex gap-2">
              {(['light', 'dark'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`flex-1 rounded-xl px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                    settings.theme === t
                      ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                      : 'border border-[#EBEAE6] bg-[#F7F7F5] text-[#5B6472] hover:text-[#09192F] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#EBEAE6] bg-white p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
            <h2 className="text-sm font-bold text-[#09192F] dark:text-white">AI Mode</h2>
            <p className="mt-1 text-xs text-[#8C93A0] dark:text-slate-400">
              {serverAIConfigured ? 'Live Gemini AI available.' : 'Offline mode recommended.'}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ aiMode: 'live' })}
                className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  settings.aiMode === 'live'
                    ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                    : 'border border-[#EBEAE6] bg-[#F7F7F5] text-[#5B6472] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                Live AI
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ aiMode: 'demo' })}
                className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  settings.aiMode === 'demo'
                    ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                    : 'border border-[#EBEAE6] bg-[#F7F7F5] text-[#5B6472] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                Offline
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#EBEAE6] bg-white p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
          <h2 className="text-sm font-bold text-[#09192F] dark:text-white">Preferences</h2>

          <div className="mt-4 space-y-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <p className="text-sm font-medium text-[#09192F] dark:text-slate-100">Default export</p>
              <select
                value={settings.defaultExportFormat}
                onChange={(e) => updateSettings({ defaultExportFormat: e.target.value as ExportFormat })}
                aria-label="Default export format"
                className="h-9 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-xs font-semibold text-[#09192F] dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
              >
                <option value="pdf">PDF (.pdf)</option>
                <option value="docx">Word (.docx)</option>
              </select>
            </div>

            <div className="divide-y divide-[#EBEAE6] border-t border-[#EBEAE6] dark:divide-slate-600/70 dark:border-slate-600/80">
              {(
                [
                  ['includeToc', 'Include Table of Contents'],
                  ['includeMissingNotes', 'Highlight empty sections'],
                  ['autoSaveEnabled', 'Auto-save changes'],
                  ['notifyOnExport', 'Export notifications'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center justify-between gap-4 py-3.5">
                  <span className="text-sm text-[#09192F] dark:text-slate-100">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[key])}
                    onChange={(e) => updateSettings({ [key]: e.target.checked })}
                    className="h-4 w-4 rounded border-[#EBEAE6] accent-[#09192F]"
                  />
                </label>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#EBEAE6] bg-white p-6 dark:border-slate-600/80 dark:bg-[#2A374C]">
          <h2 className="text-sm font-bold text-[#09192F] dark:text-white">Workspace Data</h2>
          <p className="mt-1 text-xs text-[#8C93A0] dark:text-slate-400">
            Remove local projects, document backups and activity. Supabase documents remain available.
          </p>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-700/70 dark:bg-red-900/40 dark:text-red-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Clear All Data</span>
          </button>
        </section>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Clear all workspace data?"
        description="This removes projects, document backups and activity from this browser. Documents stored in Supabase remain available."
        confirmLabel="Clear Data"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoWorkspace();
          setConfirmReset(false);
        }}
      />
    </DashboardShell>
  );
}
