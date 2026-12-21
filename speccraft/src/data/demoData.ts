import type { ActivityItem, ProjectData, SRSDocument, UserProfile } from '../types/srs';

export const DEMO_USER: UserProfile = {
  id: 'demo-user-01',
  name: '',
  email: '',
  role: '',
  organization: '',
  isDemo: true,
  createdAt: new Date().toISOString(),
};

export function createInitialDemoState(): {
  projects: ProjectData[];
  documents: SRSDocument[];
  activities: ActivityItem[];
} {
  return {
    projects: [],
    documents: [],
    activities: [],
  };
}
