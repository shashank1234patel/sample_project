export type ThemeMode = 'light' | 'dark';

export type DocumentStatus = 'Draft' | 'In Progress' | 'Completed';

export type PriorityLevel = 'High' | 'Medium' | 'Low';

export type ExportFormat = 'pdf' | 'docx';

export type AIMode = 'live' | 'demo';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  organization: string;
  isDemo: boolean;
  createdAt: string;
}

export interface UserRole {
  id: string;
  name: string;
  responsibilities: string;
  activities: string;
}

export interface FunctionalRequirement {
  id: string; // e.g., FR-001
  title: string;
  description: string;
  priority: PriorityLevel;
  userRole: string;
  expectedResult: string;
  source: 'confirmed' | 'ai-suggested';
}

export interface NonFunctionalRequirement {
  id: string; // e.g., NFR-001
  category:
    | 'Performance'
    | 'Security'
    | 'Reliability'
    | 'Scalability'
    | 'Usability'
    | 'Maintainability'
    | 'Availability'
    | 'Compatibility'
    | string;
  description: string;
  metric: string;
  source: 'confirmed' | 'ai-suggested';
}

export interface TechnicalRequirements {
  frontend: string;
  backend: string;
  database: string;
  hosting: string;
  languages: string;
  externalApis: string;
  integrations: string;
}

export interface SystemRequirements {
  hardware: string;
  software: string;
  network: string;
  browsers: string;
  operatingSystems: string;
}

export interface ExternalInterfaceRequirements {
  userInterface: string;
  hardwareInterface: string;
  softwareInterface: string;
  communicationInterface: string;
}

export interface TechRecommendationItem {
  id: string;
  layer: string;
  technology: string;
  purpose: string;
  whySelected: string;
  essential: 'Essential' | 'Optional';
  simplerAlternative: string;
}

export interface ProjectArchitectureData {
  recommendations: TechRecommendationItem[];
  frontendArchitecture: string;
  backendArchitecture: string;
  databaseNotes: string;
  apiIntegrationsNotes: string;
  authenticationRequirements: string;
  securityRequirements: string[];
  systemArchitecture: string;
  deploymentSummary: string;
  source?: AIMode;
}

export interface FullProjectIdeaInput {
  projectName: string;
  description: string;
  targetUsers: string[];
  otherUser?: string;
  mainPurpose?: string;
  additionalInfo?: string;
}

export interface FullProjectAnalysis {
  projectName: string;
  projectType: string;
  category: string;
  overview: string;
  purpose: string;
  problemsSolved: string;
  expectedOutcomes: string;
  objectives: string[];
  scopeIncluded: string[];
  scopeExcluded: string[];
  targetAudience: string;
  userRoles: Array<{
    name: string;
    responsibilities: string;
    permissions: string;
  }>;
  mainFeatures: string[];
  functionalRequirements: Array<{
    title: string;
    description: string;
    priority: PriorityLevel;
    userRole: string;
    expectedResult: string;
  }>;
  nonFunctionalRequirements: Array<{
    category: string;
    description: string;
    metric: string;
  }>;
  recommendations: TechRecommendationItem[];
  frontendArchitecture: string;
  backendArchitecture: string;
  databaseNotes: string;
  apiIntegrationsNotes: string;
  authenticationRequirements: string;
  securityRequirements: string[];
  systemArchitecture: string;
  hardwareRequirements: string;
  softwareRequirements: string;
  networkRequirements: string;
  browserSupport: string;
  operatingSystems: string;
  deploymentSummary: string;
  futureEnhancements: string[];
  assumptions: string[];
  conflictsDetected: string[];
  followUpQuestions: string[];
}

export interface ProjectData {
  id: string;
  name: string;
  description: string;
  type: string;
  category: string;
  owner: string;
  version: string;
  creationDate: string;
  updatedAt: string;
  objectives: {
    purpose: string;
    problemsSolved: string;
    expectedOutcomes: string;
    goals: string[];
  };
  targetAudience: string;
  userRoles: UserRole[];
  scope: {
    included: string[];
    excluded: string[];
    boundaries: string;
    limitations: string;
  };
  functionalRequirements: FunctionalRequirement[];
  nonFunctionalRequirements: NonFunctionalRequirement[];
  technical: TechnicalRequirements;
  system: SystemRequirements;
  interfaces: ExternalInterfaceRequirements;
  assumptions: string[];
  futureEnhancements: string[];
  architecture?: ProjectArchitectureData;
}

export interface SRSTable {
  id: string;
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface SRSSection {
  id: string;
  number: string;
  title: string;
  content: string;
  tables: SRSTable[];
  origin: 'confirmed' | 'ai-suggested' | 'assumption';
  isEmptyNote?: boolean;
}

export interface SRSDocument {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  version: string;
  author: string;
  status: DocumentStatus;
  createdAt: string;
  updatedAt: string;
  sections: SRSSection[];
  completenessScore: number;
  warnings: string[];
}

export interface ActivityItem {
  id: string;
  type: 'created' | 'edited' | 'generated' | 'exported' | 'deleted' | 'duplicated';
  documentId?: string;
  title: string;
  detail: string;
  timestamp: string;
}

export interface UserSettings {
  theme: ThemeMode;
  defaultExportFormat: ExportFormat;
  includeCoverPage: boolean;
  includeToc: boolean;
  includeMissingNotes: boolean;
  autoSaveEnabled: boolean;
  notifyOnExport: boolean;
  notifyOnValidationWarning: boolean;
  aiMode: AIMode;
}

export interface TemplateItem {
  id: string;
  name: string;
  category: string;
  summary: string;
  projectType: string;
  estimatedRoles: number;
  sampleRequirements: number;
  buildProject: (owner: string) => ProjectData;
}

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  category: string;
  message: string;
  suggestion: string;
  targetPath?: string;
}

export interface ValidationReport {
  score: number;
  issues: ValidationIssue[];
  ambiguousRequirements: Array<{
    id: string;
    title: string;
    matchedTerms: string[];
  }>;
  missingAreas: string[];
}

export interface IdeaAnalysisResult {
  projectName: string;
  summary: string;
  objectives: string[];
  scopeIncluded: string[];
  scopeExcluded: string[];
  userRoles: Array<{ name: string; description: string }>;
  functionalRequirements: Array<{
    title: string;
    description: string;
    priority: PriorityLevel;
    userRole: string;
    expectedResult: string;
  }>;
  nonFunctionalRequirements: Array<{
    category: string;
    description: string;
    metric: string;
  }>;
  followUpQuestions: string[];
  assumptions: string[];
}

export interface RequirementImprovementResult {
  improvedTitle: string;
  improvedDescription: string;
  suggestedPriority: PriorityLevel;
  expectedResult: string;
  ambiguitiesFound: string[];
  missingInformation: string[];
  qualitySummary: string;
}

export interface ProjectReviewResult {
  completenessScore: number;
  summary: string;
  missingRequirements: string[];
  potentialConflicts: string[];
  suggestions: string[];
  followUpQuestions: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'live' | 'demo';
}
