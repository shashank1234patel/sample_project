import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  ActivityItem,
  DocumentStatus,
  ProjectData,
  SRSDocument,
  ThemeMode,
  UserProfile,
  UserSettings,
} from '../types/srs';
import { DEMO_USER } from '../data/demoData';
import {
  clearAllDemoData,
  ensureInitialSeed,
  loadActiveProjectId,
  loadActivities,
  loadDocuments,
  loadProjects,
  loadSettings,
  loadUser,
  saveActiveProjectId,
  saveActivities,
  saveDocuments,
  saveProjects,
  saveSettings,
  saveUser,
} from '../services/storageService';
import {
  createSrsDocument,
  deleteSrsDocument,
  fetchSrsDocument,
  fetchSrsDocuments,
  updateSrsDocument,
} from '../services/srsDocumentService';
import { checkServerAIStatus } from '../services/aiService';
import { makeId, todayIsoDate } from '../utils/formatDate';
import { generateSRSDocument } from '../utils/generateSRS';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

interface AppContextValue {
  user: UserProfile | null;
  projects: ProjectData[];
  documents: SRSDocument[];
  documentsLoading: boolean;
  documentsError: string | null;
  documentGenerating: boolean;
  pendingLocalDocuments: number;
  importingDocuments: boolean;
  importLocalDocuments: () => Promise<void>;
  reloadDocuments: () => void;
  fetchDocument: (id: string) => Promise<SRSDocument | null>;
  activities: ActivityItem[];
  settings: UserSettings;
  activeProjectId: string;
  activeProject: ProjectData | null;
  serverAIConfigured: boolean;
  toasts: ToastMessage[];
  loginDemo: (payload?: { name?: string; email?: string; organization?: string; role?: string }) => void;
  signupDemo: (payload: { name: string; email: string; organization?: string; role?: string }) => void;
  logoutDemo: () => void;
  updateProfile: (updates: Partial<Pick<UserProfile, 'name' | 'email' | 'role' | 'organization'>>) => void;
  setTheme: (theme: ThemeMode) => void;
  updateSettings: (updates: Partial<UserSettings>) => void;
  setActiveProjectId: (id: string) => void;
  upsertProject: (project: ProjectData, logLabel?: string) => ProjectData;
  createBlankProject: (overrides?: Partial<ProjectData>) => ProjectData;
  deleteProject: (projectId: string) => void;
  generateDocumentFromProject: (project: ProjectData) => Promise<SRSDocument | null>;
  saveDocument: (doc: SRSDocument, logActivity?: boolean) => Promise<boolean>;
  updateDocumentStatus: (docId: string, status: DocumentStatus) => Promise<void>;
  duplicateDocument: (docId: string) => Promise<SRSDocument | null>;
  deleteDocument: (docId: string) => Promise<boolean>;
  recordExport: (doc: SRSDocument, format: 'pdf' | 'docx') => void;
  resetDemoWorkspace: () => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

// Keep writes in order when an autosave overlaps a later edit or deletion.
let documentWrites: Promise<void> = Promise.resolve();
function queueDocumentWrite<T>(write: () => Promise<T>): Promise<T> {
  const result = documentWrites.then(write);
  documentWrites = result.then(() => undefined, () => undefined);
  return result;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to access saved documents.';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  ensureInitialSeed();

  const [user, setUser] = useState<UserProfile | null>(() => loadUser());
  const [projects, setProjects] = useState<ProjectData[]>(() => loadProjects());
  const [documents, setDocuments] = useState<SRSDocument[]>([]);
  const [localDocuments, setLocalDocuments] = useState<SRSDocument[]>(() => loadDocuments());
  const localDocumentsRef = useRef(localDocuments);
  const [importingDocuments, setImportingDocuments] = useState(false);
  const importingRef = useRef(false);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [documentGenerating, setDocumentGenerating] = useState(false);
  const generatingRef = useRef(false);
  const [documentLoadVersion, setDocumentLoadVersion] = useState(0);
  const [activities, setActivities] = useState<ActivityItem[]>(() => loadActivities());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [activeProjectId, setActiveProjectIdState] = useState<string>(() => {
    const stored = loadActiveProjectId();
    const list = loadProjects();
    if (stored && list.some((p) => p.id === stored)) return stored;
    return list[0]?.id || '';
  });
  const [serverAIConfigured, setServerAIConfigured] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Apply light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  // Check if backend Gemini AI key is configured
  useEffect(() => {
    checkServerAIStatus().then((status) => {
      setServerAIConfigured(status.configured);
      if (!status.configured) {
        setSettings((prev) => (prev.aiMode === 'live' ? { ...prev, aiMode: 'demo' } : prev));
      }
    });
  }, []);

  // Persist collections on change
  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  const reloadDocuments = useCallback(() => setDocumentLoadVersion((version) => version + 1), []);
  const userId = user?.id;
  useEffect(() => {
    let cancelled = false;
    if (!userId) {
      setDocuments([]);
      setDocumentsLoading(false);
      setDocumentsError(null);
      return;
    }
    setDocumentsLoading(true);
    setDocumentsError(null);
    documentWrites.then(fetchSrsDocuments).then((saved) => {
      if (!cancelled) setDocuments(saved);
    }).catch((error: unknown) => {
      if (!cancelled) {
        // Demo sign-in is browser-local, so use browser storage when Supabase RLS
        // does not allow this anonymous client to read the document table.
        setDocuments(localDocumentsRef.current);
        setDocumentsError(null);
      }
    }).finally(() => {
      if (!cancelled) setDocumentsLoading(false);
    });
    return () => { cancelled = true; };
  }, [userId, documentLoadVersion]);

  useEffect(() => {
    saveActivities(activities);
  }, [activities]);

  useEffect(() => {
    saveActiveProjectId(activeProjectId);
  }, [activeProjectId]);

  const addActivity = useCallback((item: Omit<ActivityItem, 'id' | 'timestamp'>) => {
    setActivities((prev) => [
      { ...item, id: makeId('act'), timestamp: new Date().toISOString() },
      ...prev.slice(0, 39),
    ]);
  }, []);

  const loginDemo = useCallback(
    (payload?: { name?: string; email?: string; organization?: string; role?: string }) => {
      const nextUser: UserProfile = {
        ...DEMO_USER,
        name: payload?.name?.trim() || DEMO_USER.name,
        email: payload?.email?.trim() || DEMO_USER.email,
        organization: payload?.organization?.trim() || DEMO_USER.organization,
        role: payload?.role?.trim() || DEMO_USER.role,
        isDemo: true,
      };
      setUser(nextUser);
      saveUser(nextUser);
      pushToast({ type: 'success', title: `Signed in as ${nextUser.name}`, description: 'Demo local session active.' });
    },
    [pushToast]
  );

  const signupDemo = useCallback(
    (payload: { name: string; email: string; organization?: string; role?: string }) => {
      const nextUser: UserProfile = {
        id: makeId('usr'),
        name: payload.name.trim(),
        email: payload.email.trim(),
        organization: payload.organization?.trim() || 'Independent Team',
        role: payload.role?.trim() || 'Product Builder',
        isDemo: true,
        createdAt: new Date().toISOString(),
      };
      setUser(nextUser);
      saveUser(nextUser);
      pushToast({
        type: 'success',
        title: 'Demo account created',
        description: 'Your projects are saved locally in this browser.',
      });
    },
    [pushToast]
  );

  const logoutDemo = useCallback(() => {
    setUser(null);
    saveUser(null);
    pushToast({ type: 'info', title: 'Signed out', description: 'Your saved documents remain available.' });
  }, [pushToast]);

  const updateProfile = useCallback(
    (updates: Partial<Pick<UserProfile, 'name' | 'email' | 'role' | 'organization'>>) => {
      setUser((prev) => {
        const base = prev || DEMO_USER;
        const updated = { ...base, ...updates };
        saveUser(updated);
        return updated;
      });
      pushToast({ type: 'success', title: 'Profile updated' });
    },
    [pushToast]
  );

  const setTheme = useCallback((theme: ThemeMode) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  }, []);

  const setActiveProjectId = useCallback((id: string) => {
    setActiveProjectIdState(id);
  }, []);

  const createBlankProject = useCallback(
    (overrides?: Partial<ProjectData>): ProjectData => {
      const now = new Date().toISOString();
      return {
        id: makeId('proj'),
        name: '',
        description: '',
        type: 'Web Application',
        category: 'SaaS / Productivity',
        owner: user?.name || DEMO_USER.name,
        version: '1.0',
        creationDate: todayIsoDate(),
        updatedAt: now,
        objectives: {
          purpose: '',
          problemsSolved: '',
          expectedOutcomes: '',
          goals: [],
        },
        targetAudience: '',
        userRoles: [],
        scope: {
          included: [],
          excluded: [],
          boundaries: '',
          limitations: '',
        },
        functionalRequirements: [],
        nonFunctionalRequirements: [],
        technical: {
          frontend: '',
          backend: '',
          database: '',
          hosting: '',
          languages: '',
          externalApis: '',
          integrations: '',
        },
        system: {
          hardware: '',
          software: '',
          network: '',
          browsers: '',
          operatingSystems: '',
        },
        interfaces: {
          userInterface: '',
          hardwareInterface: '',
          softwareInterface: '',
          communicationInterface: '',
        },
        assumptions: [],
        futureEnhancements: [],
        ...overrides,
      };
    },
    [user]
  );

  const upsertProject = useCallback(
    (project: ProjectData, logLabel?: string): ProjectData => {
      const updated = { ...project, updatedAt: new Date().toISOString() };
      let existed = false;
      setProjects((prev) => {
        const idx = prev.findIndex((p) => p.id === updated.id);
        if (idx >= 0) {
          existed = true;
          const copy = [...prev];
          copy[idx] = updated;
          return copy;
        }
        return [updated, ...prev];
      });
      setActiveProjectIdState(updated.id);
      if (logLabel) {
        addActivity({
          type: existed ? 'edited' : 'created',
          title: logLabel,
          detail: updated.name || 'Untitled Project',
        });
      }
      return updated;
    },
    [addActivity]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setActiveProjectIdState((prev) => (prev === projectId ? '' : prev));
    },
    []
  );

  const reportDocumentError = useCallback((title: string, error: unknown) => {
    pushToast({ type: 'error', title, description: errorMessage(error) });
  }, [pushToast]);

  const saveDocumentLocally = useCallback((doc: SRSDocument) => {
    const next = [doc, ...localDocumentsRef.current.filter((item) => item.id !== doc.id)];
    localDocumentsRef.current = next;
    saveDocuments(next);
    setLocalDocuments(next);
    setDocuments((prev) => [doc, ...prev.filter((item) => item.id !== doc.id)]);
  }, []);

  const removeLocalDocument = useCallback((id: string) => {
    const next = localDocumentsRef.current.filter((item) => item.id !== id);
    localDocumentsRef.current = next;
    saveDocuments(next);
    setLocalDocuments(next);
    setDocuments((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pendingLocalDocuments = localDocuments.filter((local) => !documents.some((doc) => doc.id === local.id));
  const importLocalDocuments = useCallback(async () => {
    if (importingRef.current || documentsLoading || documentsError) return;
    const pending = localDocuments.filter((local) => !documents.some((doc) => doc.id === local.id));
    if (!pending.length) return;
    importingRef.current = true;
    setImportingDocuments(true);
    let imported = 0;
    try {
      for (const doc of pending) {
        await queueDocumentWrite(() => createSrsDocument(doc));
        setDocuments((prev) => [doc, ...prev.filter((item) => item.id !== doc.id)]);
        imported += 1;
      }
      pushToast({ type: 'success', title: 'Documents imported', description: `${imported} document(s) saved to Supabase.` });
    } catch (error) {
      reportDocumentError(`Import stopped after ${imported} document(s)`, error);
    } finally {
      importingRef.current = false;
      setImportingDocuments(false);
    }
  }, [documents, documentsError, documentsLoading, localDocuments, pushToast, reportDocumentError]);

  const fetchDocument = useCallback(async (id: string): Promise<SRSDocument | null> => {
    await documentWrites;
    try {
      const doc = await fetchSrsDocument(id);
      if (doc) setDocuments((prev) => [doc, ...prev.filter((item) => item.id !== id)]);
      return doc;
    } catch (error) {
      const local = localDocumentsRef.current.find((item) => item.id === id);
      if (local) return local;
      throw error;
    }
  }, []);

  const generateDocumentFromProject = useCallback(
    async (project: ProjectData): Promise<SRSDocument | null> => {
      if (generatingRef.current) return null;
      generatingRef.current = true;
      setDocumentGenerating(true);
      try {
        upsertProject(project);
        const doc = generateSRSDocument(project, {
          includeToc: settings.includeToc,
          includeMissingNotes: settings.includeMissingNotes,
        });
        let savedLocally = false;
        try {
          await queueDocumentWrite(() => createSrsDocument(doc));
        } catch {
          saveDocumentLocally(doc);
          savedLocally = true;
        }
        if (!savedLocally) setDocuments((prev) => [doc, ...prev]);
        addActivity({
          type: 'generated',
          documentId: doc.id,
          title: `Generated ${doc.projectName} SRS`,
          detail: `${doc.sections.length} sections · ${doc.completenessScore}% complete`,
        });
        pushToast({
          type: savedLocally ? 'warning' : 'success',
          title: savedLocally ? 'SRS saved in this browser' : 'SRS document generated',
          description: savedLocally
            ? 'Supabase could not save to srs_documents. The document is stored locally on this device.'
            : `${doc.sections.length} sections ready to review and edit.`,
        });
        return doc;
      } catch (error) {
        reportDocumentError('Could not save generated document', error);
        return null;
      } finally {
        generatingRef.current = false;
        setDocumentGenerating(false);
      }
    },
    [addActivity, pushToast, reportDocumentError, saveDocumentLocally, settings.includeMissingNotes, settings.includeToc, upsertProject]
  );

  const saveDocument = useCallback(
    async (doc: SRSDocument, logActivity = false): Promise<boolean> => {
      const updated = { ...doc, updatedAt: new Date().toISOString() };
      try {
        await queueDocumentWrite(() => updateSrsDocument(updated));
      } catch (error) {
        const alreadyLocal = localDocumentsRef.current.some((item) => item.id === updated.id);
        saveDocumentLocally(updated);
        if (!alreadyLocal) {
          pushToast({
            type: 'warning',
            title: 'Saved in this browser',
            description: `Supabase save failed: ${errorMessage(error)}`,
          });
        }
        if (logActivity) {
          addActivity({
            type: 'edited',
            documentId: updated.id,
            title: `Updated ${updated.projectName} SRS`,
            detail: `Version ${updated.version} · ${updated.status}`,
          });
        }
        return true;
      }
      setDocuments((prev) => {
        const idx = prev.findIndex((d) => d.id === updated.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = updated;
          return copy;
        }
        return [updated, ...prev];
      });
      if (logActivity) {
        addActivity({
          type: 'edited',
          documentId: updated.id,
          title: `Updated ${updated.projectName} SRS`,
          detail: `Version ${updated.version} · ${updated.status}`,
        });
      }
      return true;
    },
    [addActivity, pushToast, reportDocumentError, saveDocumentLocally]
  );

  const updateDocumentStatus = useCallback(
    async (docId: string, status: DocumentStatus) => {
      const doc = documents.find((item) => item.id === docId);
      if (doc && await saveDocument({ ...doc, status }, true)) {
        pushToast({ type: 'success', title: `Status updated to ${status}` });
      }
    },
    [documents, pushToast, saveDocument]
  );

  const duplicateDocument = useCallback(
    async (docId: string): Promise<SRSDocument | null> => {
      const source = documents.find((d) => d.id === docId);
      if (!source) return null;
      const now = new Date().toISOString();
      const copy: SRSDocument = {
        ...source,
        id: makeId('doc'),
        projectName: `${source.projectName} (Copy)`,
        title: `${source.projectName} (Copy) — Software Requirement Specification`,
        status: 'Draft',
        createdAt: now,
        updatedAt: now,
        sections: source.sections.map((s) => ({
          ...s,
          id: makeId('sec'),
          tables: s.tables.map((t) => ({ ...t, id: makeId('tbl') })),
        })),
      };
      try {
        await queueDocumentWrite(() => createSrsDocument(copy));
      } catch (error) {
        saveDocumentLocally(copy);
        pushToast({
          type: 'warning',
          title: 'Copy saved in this browser',
          description: `Supabase save failed: ${errorMessage(error)}`,
        });
      }
      if (!localDocumentsRef.current.some((item) => item.id === copy.id)) {
        setDocuments((prev) => [copy, ...prev]);
      }
      addActivity({
        type: 'duplicated',
        documentId: copy.id,
        title: `Duplicated ${source.projectName}`,
        detail: 'Saved as a new draft copy',
      });
      pushToast({ type: 'success', title: 'Document duplicated' });
      return copy;
    },
    [addActivity, documents, pushToast, reportDocumentError, saveDocumentLocally]
  );

  const deleteDocument = useCallback(
    async (docId: string): Promise<boolean> => {
      const target = documents.find((d) => d.id === docId);
      try {
        await queueDocumentWrite(() => deleteSrsDocument(docId));
      } catch (error) {
        if (!localDocumentsRef.current.some((item) => item.id === docId)) {
          reportDocumentError('Could not delete document', error);
          return false;
        }
        removeLocalDocument(docId);
        pushToast({
          type: 'warning',
          title: 'Removed this browser copy',
          description: `Supabase could not delete the remote document: ${errorMessage(error)}`,
        });
        return true;
      }
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      if (target) {
        addActivity({
          type: 'deleted',
          title: `Deleted ${target.projectName} SRS`,
          detail: 'Removed from workspace',
        });
      }
      pushToast({ type: 'info', title: 'Document deleted' });
      return true;
    },
    [addActivity, documents, pushToast, removeLocalDocument, reportDocumentError]
  );

  const recordExport = useCallback(
    (doc: SRSDocument, format: 'pdf' | 'docx') => {
      addActivity({
        type: 'exported',
        documentId: doc.id,
        title: `Exported ${doc.projectName} (${format.toUpperCase()})`,
        detail: `Version ${doc.version}`,
      });
      if (settings.notifyOnExport) {
        pushToast({
          type: 'success',
          title: `${format.toUpperCase()} downloaded`,
          description: `${doc.projectName} v${doc.version}`,
        });
      }
    },
    [addActivity, pushToast, settings.notifyOnExport]
  );

  const resetDemoWorkspace = useCallback(() => {
    clearAllDemoData();
    localDocumentsRef.current = [];
    setLocalDocuments([]);
    setProjects([]);
    setActivities([]);
    setActiveProjectIdState('');
    pushToast({ type: 'info', title: 'Local workspace data cleared' });
  }, [pushToast]);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0] || null;

  return (
    <AppContext.Provider
      value={{
        user,
        projects,
        documents,
        documentsLoading,
        documentsError,
        documentGenerating,
        pendingLocalDocuments: pendingLocalDocuments.length,
        importingDocuments,
        importLocalDocuments,
        reloadDocuments,
        fetchDocument,
        activities,
        settings,
        activeProjectId,
        activeProject,
        serverAIConfigured,
        toasts,
        loginDemo,
        signupDemo,
        logoutDemo,
        updateProfile,
        setTheme,
        updateSettings,
        setActiveProjectId,
        upsertProject,
        createBlankProject,
        deleteProject,
        generateDocumentFromProject,
        saveDocument,
        updateDocumentStatus,
        duplicateDocument,
        deleteDocument,
        recordExport,
        resetDemoWorkspace,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
