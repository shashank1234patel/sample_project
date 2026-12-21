import type {
  ActivityItem,
  ProjectData,
  SRSDocument,
  UserProfile,
  UserSettings,
} from '../types/srs';

const KEYS = {
  user: 'speccraft_user_v1',
  projects: 'speccraft_projects_v1',
  documents: 'speccraft_documents_v1',
  activities: 'speccraft_activities_v1',
  settings: 'speccraft_settings_v1',
  activeProjectId: 'speccraft_active_project_v1',
  seeded: 'speccraft_seeded_v1',
  cleanV2: 'speccraft_clean_state_v2',
};

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  defaultExportFormat: 'pdf',
  includeCoverPage: true,
  includeToc: true,
  includeMissingNotes: true,
  autoSaveEnabled: true,
  notifyOnExport: true,
  notifyOnValidationWarning: true,
  aiMode: 'live',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function ensureInitialSeed(): void {
  if (typeof window === 'undefined') return;
  const cleaned = window.localStorage.getItem(KEYS.cleanV2);
  if (!cleaned) {
    // Keep existing workspace data available for document import.
    window.localStorage.setItem(KEYS.cleanV2, 'true');
  }
}

export function loadUser(): UserProfile | null {
  return readJson<UserProfile | null>(KEYS.user, null);
}

export function saveUser(user: UserProfile | null): void {
  if (!user) {
    window.localStorage.removeItem(KEYS.user);
    return;
  }
  writeJson(KEYS.user, user);
}

export function loadProjects(): ProjectData[] {
  return readJson<ProjectData[]>(KEYS.projects, []);
}

export function saveProjects(projects: ProjectData[]): void {
  writeJson(KEYS.projects, projects);
}

export function loadDocuments(): SRSDocument[] {
  return readJson<SRSDocument[]>(KEYS.documents, []);
}

export function saveDocuments(documents: SRSDocument[]): void {
  writeJson(KEYS.documents, documents);
}

export function loadActivities(): ActivityItem[] {
  return readJson<ActivityItem[]>(KEYS.activities, []);
}

export function saveActivities(activities: ActivityItem[]): void {
  writeJson(KEYS.activities, activities.slice(0, 40));
}

export function loadSettings(): UserSettings {
  const stored = readJson<Partial<UserSettings>>(KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...stored };
}

export function saveSettings(settings: UserSettings): void {
  writeJson(KEYS.settings, settings);
}

export function loadActiveProjectId(): string {
  return readJson<string>(KEYS.activeProjectId, '');
}

export function saveActiveProjectId(id: string): void {
  writeJson(KEYS.activeProjectId, id);
}

export function clearAllDemoData(): void {
  window.localStorage.removeItem(KEYS.projects);
  window.localStorage.removeItem(KEYS.documents);
  window.localStorage.removeItem(KEYS.activities);
  window.localStorage.removeItem(KEYS.activeProjectId);
  window.localStorage.removeItem(KEYS.seeded);
  window.localStorage.setItem(KEYS.cleanV2, 'true');
}
