import type {
  AIMode,
  ChatMessage,
  FullProjectAnalysis,
  FullProjectIdeaInput,
  IdeaAnalysisResult,
  PriorityLevel,
  ProjectData,
  ProjectReviewResult,
  RequirementImprovementResult,
  TechRecommendationItem,
} from '../types/srs';
import { makeId } from '../utils/formatDate';
import { validateProjectRequirements } from '../utils/validateRequirements';

export interface AIStatusResponse {
  configured: boolean;
  provider: string;
}

export async function checkServerAIStatus(): Promise<AIStatusResponse> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return { configured: false, provider: 'offline-template-only' };
    return (await res.json()) as AIStatusResponse;
  } catch {
    return { configured: false, provider: 'offline-template-only' };
  }
}

function buildContextString(project: ProjectData | null): string {
  if (!project) return '';
  return [
    `Project Name: ${project.name}`,
    `Type / Category: ${project.type} / ${project.category}`,
    `Description: ${project.description}`,
    `Purpose: ${project.objectives.purpose}`,
    `Roles: ${project.userRoles.map((r) => r.name).join(', ') || 'Not specified'}`,
    `Functional Requirements (${project.functionalRequirements.length}): ${project.functionalRequirements
      .slice(0, 12)
      .map((f) => `${f.id} ${f.title}`)
      .join('; ')}`,
    `Non-Functional Requirements (${project.nonFunctionalRequirements.length}): ${project.nonFunctionalRequirements
      .map((n) => `${n.category}: ${n.metric}`)
      .join('; ')}`,
  ].join('\n');
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof payload?.error === 'string' ? payload.error : `Request failed (${res.status})`);
  }
  return payload as T;
}

// ---------- Deterministic Offline Template Mode ----------

function offlineAnalyzeIdea(idea: string): IdeaAnalysisResult {
  const cleanIdea = idea.trim();
  const titleGuess =
    cleanIdea
      .replace(/^(create|build|design|develop|make)\s+(a|an|the)\s+/i, '')
      .replace(/[.!?]+$/, '')
      .slice(0, 48)
      .trim() || 'Software Application';
  const capitalized = titleGuess.charAt(0).toUpperCase() + titleGuess.slice(1);

  return {
    projectName: capitalized,
    summary: `[Offline Template Draft] A structured software system to address: "${cleanIdea}". Refine this summary with specific business workflows and deployment constraints.`,
    objectives: [
      `Digitize core operations described for ${capitalized}.`,
      'Centralize user records, permissions, and audit timestamps.',
      'Provide clear reporting and status visibility for stakeholders.',
    ],
    scopeIncluded: [
      'User authentication and role-based access control',
      'Core record creation, search, filtering, and editing',
      'Dashboard overview and exportable summary reports',
    ],
    scopeExcluded: [
      'Third-party legacy ERP migrations unless specified',
      'Native hardware firmware integrations',
    ],
    userRoles: [
      { name: 'Administrator', description: 'Manages users, system settings, and compliance reports.' },
      { name: 'Primary User', description: 'Performs core day-to-day workflows and reviews personal history.' },
      { name: 'Reviewer / Manager', description: 'Approves submitted items and tracks operational status.' },
    ],
    functionalRequirements: [
      {
        title: 'User Registration and Authentication',
        description: 'The system shall authenticate users securely and enforce role-based access permissions.',
        priority: 'High',
        userRole: 'All Users',
        expectedResult: 'Authorized users reach their permitted workspace; invalid attempts return a clear error.',
      },
      {
        title: 'Core Record Management (CRUD)',
        description: `The system shall allow authorized users to create, view, update, and archive primary records for ${capitalized}.`,
        priority: 'High',
        userRole: 'Primary User',
        expectedResult: 'Changes validate inputs before saving and persist with updated timestamps.',
      },
      {
        title: 'Search and Filtering',
        description: 'The system shall support keyword search and status/date filters across active records.',
        priority: 'Medium',
        userRole: 'Primary User',
        expectedResult: 'Matching records appear accurately with empty-state guidance when none match.',
      },
      {
        title: 'Exportable Summary Report',
        description: 'The system shall allow administrators to export filtered records and summaries as PDF or CSV.',
        priority: 'Medium',
        userRole: 'Administrator',
        expectedResult: 'Downloaded files match the active filter criteria.',
      },
    ],
    nonFunctionalRequirements: [
      { category: 'Security', description: 'Encrypt data in transit and enforce role checks on all mutations.', metric: 'TLS 1.2+ and zero unauthorized endpoint access.' },
      { category: 'Performance', description: 'Primary list and search views respond reliably under expected load.', metric: '95th percentile response time < 500 ms.' },
      { category: 'Reliability', description: 'Input validation prevents partial or corrupted record updates.', metric: 'Automated daily backups and clear error recovery.' },
    ],
    followUpQuestions: [
      'Who are the exact external stakeholders or paying customers?',
      'Which compliance or privacy regulations apply to your data?',
      'Do you need payment processing, SMS/email notifications, or external API sync?',
    ],
    assumptions: [
      'Offline Template Mode generated starter requirements using standard IEEE-830 patterns; no live AI model was queried.',
      'Replace placeholder role names and performance thresholds with verified stakeholder commitments.',
    ],
  };
}

function offlineImproveRequirement(
  title: string,
  description: string,
  userRole: string
): RequirementImprovementResult {
  const lower = description.toLowerCase();
  const flagged = ['fast', 'easy', 'simple', 'user-friendly', 'secure', 'reliable', 'scalable', 'etc', 'quick', 'seamless'].filter(
    (term) => new RegExp(`\\b${term}\\b`, 'i').test(lower)
  );
  const missing: string[] = [];
  if (!/\d+/.test(description)) missing.push('No measurable numeric target (e.g., response time, limit, or percentage).');
  if (!/shall|must/i.test(description)) missing.push('Missing testable normative phrasing ("The system shall...").');
  if (!/error|invalid|fail|reject|deny/i.test(description)) missing.push('Missing failure or invalid-input behavior.');

  const cleaned = description.trim().replace(/\.+$/, '');
  const rewritten = /^the system shall/i.test(cleaned)
    ? `${cleaned}, logging an audit timestamp and returning clear validation feedback when inputs are invalid.`
    : `The system shall allow ${userRole || 'an authorized user'} to ${cleaned.charAt(0).toLowerCase() + cleaned.slice(1)}, returning a clear confirmation or validation error message.`;

  return {
    improvedTitle: title.trim() || 'Refined Functional Requirement',
    improvedDescription: rewritten,
    suggestedPriority: /login|auth|pay|security|backup|encrypt|delete/i.test(lower) ? 'High' : 'Medium',
    expectedResult:
      'Action completes within the agreed SLA (< 2 seconds), persists the updated record, and surfaces an explicit error on invalid input.',
    ambiguitiesFound:
      flagged.length > 0
        ? flagged.map((t) => `"${t}" is subjective and should be replaced with a verifiable threshold.`)
        : ['No common subjective buzzwords detected by the offline rule scan.'],
    missingInformation: missing.length > 0 ? missing : ['Confirm edge-case behavior and stakeholder sign-off criteria.'],
    qualitySummary:
      'Offline Template Mode review: rewrote into testable "The system shall..." phrasing. Switch to Live Gemini AI for deep domain-specific critique.',
  };
}

function offlineReviewProject(project: ProjectData): ProjectReviewResult {
  const report = validateProjectRequirements(project);
  const conflicts: string[] = [];
  const highCount = project.functionalRequirements.filter((f) => f.priority === 'High').length;
  if (project.functionalRequirements.length > 0 && highCount === project.functionalRequirements.length) {
    conflicts.push('Every functional requirement is marked High priority; consider differentiating MVP vs. follow-up scope.');
  }
  return {
    completenessScore: report.score,
    summary: `Offline deterministic audit found ${report.issues.length} item(s) to review. Current completeness score is ${report.score}%.`,
    missingRequirements: report.missingAreas,
    potentialConflicts: conflicts,
    suggestions: report.issues.map((i) => i.suggestion),
    followUpQuestions: [
      'Have all High-priority requirements been confirmed with measurable expected results?',
      'What backup, recovery, and security compliance targets apply before release?',
    ],
  };
}

function offlineChatReply(message: string, project: ProjectData | null): string {
  const lower = message.toLowerCase();
  const projectLabel = project?.name ? `**${project.name}**` : 'your project';

  if (lower.includes('security')) {
    return `For ${projectLabel}, consider including these baseline security requirements (Offline Template Mode):\n- Role-based access control (RBAC) verified on every data mutation.\n- TLS 1.2+ encryption for all network requests.\n- Adaptive password hashing and session expiration after inactivity.\n- Validation and sanitization of all user-supplied inputs.\n- Audit logging for sensitive actions (deletions, role changes, exports).\n\nFollow-up: Does your project store regulated data (health, financial, or student records)?`;
  }
  if (lower.includes('what are functional')) {
    return `**Functional requirements** describe what the software must *do* — specific behaviors, workflows, inputs, and expected outputs.\n\nExamples:\n- "The system shall allow users to reset forgotten passwords using a time-limited email link."\n- "The system shall block course enrollment when seat capacity reaches zero."\n\nBy contrast, **non-functional requirements** define *how well* it performs (speed, security, uptime, accessibility).\n\nFollow-up: Which core workflow in ${projectLabel} would you like to turn into FR entries first?`;
  }
  if (lower.includes('missing') || lower.includes('review')) {
    if (project) {
      const report = validateProjectRequirements(project);
      const top = report.missingAreas.slice(0, 5);
      return `Quick deterministic check for ${projectLabel} (${report.score}% complete):\n${
        top.length > 0 ? top.map((m) => `- Missing/incomplete: ${m}`).join('\n') : '- Core sections look well populated!'
      }\n\nNote: Running in Offline Template Mode. Switch to Live Gemini AI for contextual analysis.`;
    }
  }
  return `Here is a structured starting checklist for ${projectLabel} (Offline Template Mode — no live model called):\n- **Authentication & Roles**: Sign-up, login, password reset, and role permissions.\n- **Core Workflows**: Create, read, update, archive, and search primary records.\n- **Error Handling**: Clear feedback on invalid forms or network errors.\n- **Non-Functional Targets**: Performance (< 500 ms p95), security (TLS + RBAC), and accessibility.\n- **Reporting / Export**: PDF or CSV downloads matching user filters.\n\nFollow-up: Paste a single unclear requirement or project idea in the analyzer tabs to generate structured JSON items.`;
}

// ---------- Public Modular AI API ----------

export async function analyzeProjectIdea(
  idea: string,
  mode: AIMode
): Promise<{ result: IdeaAnalysisResult; source: AIMode }> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 350));
    return { result: offlineAnalyzeIdea(idea), source: 'demo' };
  }
  const response = await postJson<{ result: IdeaAnalysisResult }>('/api/ai/analyze-idea', { idea });
  return { result: response.result, source: 'live' };
}

export async function generateAdditionalRequirements(
  project: ProjectData,
  focus: string,
  mode: AIMode
): Promise<{
  functionalRequirements: IdeaAnalysisResult['functionalRequirements'];
  nonFunctionalRequirements: IdeaAnalysisResult['nonFunctionalRequirements'];
  followUpNotes: string[];
  source: AIMode;
}> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 350));
    const sample = offlineAnalyzeIdea(`${project.name}: ${focus || project.description}`);
    return {
      functionalRequirements: sample.functionalRequirements.slice(0, 3),
      nonFunctionalRequirements: sample.nonFunctionalRequirements.slice(0, 2),
      followUpNotes: sample.assumptions,
      source: 'demo',
    };
  }
  const response = await postJson<{
    result: {
      functionalRequirements: IdeaAnalysisResult['functionalRequirements'];
      nonFunctionalRequirements: IdeaAnalysisResult['nonFunctionalRequirements'];
      followUpNotes: string[];
    };
  }>('/api/ai/generate-requirements', {
    projectName: project.name,
    description: project.description,
    focus,
    existingTitles: project.functionalRequirements.map((f) => f.title),
  });
  return { ...response.result, source: 'live' };
}

export async function improveRequirement(
  title: string,
  description: string,
  userRole: string,
  mode: AIMode
): Promise<{ result: RequirementImprovementResult; source: AIMode }> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 300));
    return { result: offlineImproveRequirement(title, description, userRole), source: 'demo' };
  }
  const response = await postJson<{ result: RequirementImprovementResult }>('/api/ai/improve-requirement', {
    title,
    description,
    userRole,
  });
  return { result: response.result, source: 'live' };
}

export async function reviewProjectWithAI(
  project: ProjectData,
  mode: AIMode
): Promise<{ result: ProjectReviewResult; source: AIMode }> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 300));
    return { result: offlineReviewProject(project), source: 'demo' };
  }
  const response = await postJson<{ result: ProjectReviewResult }>('/api/ai/review-project', { project });
  return { result: response.result, source: 'live' };
}

export async function regenerateSectionWithAI(
  sectionTitle: string,
  currentContent: string,
  instruction: string,
  project: ProjectData | null,
  mode: AIMode
): Promise<{ content: string; notes: string[]; source: AIMode }> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 300));
    return {
      content: `${currentContent.trim()}\n\n[Offline Template Refinement — ${sectionTitle}]: Ensure all statements remain verifiable, avoid subjective adjectives, and link open questions to a named stakeholder before baseline approval.`,
      notes: ['Refined locally in Offline Template Mode. Switch to Live Gemini AI for full rewriting.'],
      source: 'demo',
    };
  }
  const response = await postJson<{ result: { content: string; notes: string[] } }>(
    '/api/ai/regenerate-section',
    {
      sectionTitle,
      currentContent,
      instruction,
      projectContext: buildContextString(project),
    }
  );
  return { ...response.result, source: 'live' };
}

export async function sendAIChatMessage(
  message: string,
  history: ChatMessage[],
  project: ProjectData | null,
  mode: AIMode
): Promise<{ reply: string; source: AIMode }> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 300));
    return { reply: offlineChatReply(message, project), source: 'demo' };
  }
  const response = await postJson<{ reply: string }>('/api/ai/chat', {
    message,
    projectContext: buildContextString(project),
    history: history.map((h) => ({ role: h.role, content: h.content })),
  });
  return { reply: response.reply, source: 'live' };
}

// ---------- Full Project Architect Analysis ----------

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((v) => String(v ?? '').trim()).filter(Boolean) : [];
}

function asPriority(value: unknown): PriorityLevel {
  return value === 'High' || value === 'Low' ? value : 'Medium';
}

type RawFullProjectAnalysis = Omit<Partial<FullProjectAnalysis>, 'recommendations'> & {
  recommendations?: Array<Omit<TechRecommendationItem, 'id'> & { id?: string }>;
};

function normalizeFullAnalysis(raw: RawFullProjectAnalysis, input: FullProjectIdeaInput): FullProjectAnalysis {
  const recommendations: TechRecommendationItem[] = Array.isArray(raw.recommendations)
    ? raw.recommendations
        .filter((item) => item && typeof item === 'object' && item.technology)
        .map((item) => ({
          id: makeId('tech'),
          layer: String(item.layer || 'Technology').trim(),
          technology: String(item.technology || '').trim(),
          purpose: String(item.purpose || 'Supports core application functionality.').trim(),
          whySelected: String(item.whySelected || 'Recommended based on project goals and maintainability.').trim(),
          essential: item.essential === 'Optional' ? 'Optional' : 'Essential',
          simplerAlternative: String(item.simplerAlternative || 'Managed or low-code alternative if scope stays small.').trim(),
        }))
    : [];

  return {
    projectName: String(raw.projectName || input.projectName || 'Untitled Project').trim(),
    projectType: String(raw.projectType || 'Web Application').trim(),
    category: String(raw.category || 'Software Application').trim(),
    overview: String(raw.overview || input.description).trim(),
    purpose: String(raw.purpose || input.mainPurpose || input.description).trim(),
    problemsSolved: String(raw.problemsSolved || '').trim(),
    expectedOutcomes: String(raw.expectedOutcomes || '').trim(),
    objectives: asStringArray(raw.objectives),
    scopeIncluded: asStringArray(raw.scopeIncluded),
    scopeExcluded: asStringArray(raw.scopeExcluded),
    targetAudience: String(
      raw.targetAudience ||
        [...input.targetUsers.filter((u) => u !== 'Other'), input.otherUser || ''].filter(Boolean).join(', ') ||
        'General application users'
    ).trim(),
    userRoles: Array.isArray(raw.userRoles)
      ? raw.userRoles
          .filter((r) => r && r.name)
          .map((r) => ({
            name: String(r.name).trim(),
            responsibilities: String(r.responsibilities || '').trim(),
            permissions: String(r.permissions || '').trim(),
          }))
      : [],
    mainFeatures: asStringArray(raw.mainFeatures),
    functionalRequirements: Array.isArray(raw.functionalRequirements)
      ? raw.functionalRequirements
          .filter((f) => f && f.title)
          .map((f) => ({
            title: String(f.title).trim(),
            description: String(f.description || '').trim(),
            priority: asPriority(f.priority),
            userRole: String(f.userRole || 'All Users').trim(),
            expectedResult: String(f.expectedResult || '').trim(),
          }))
      : [],
    nonFunctionalRequirements: Array.isArray(raw.nonFunctionalRequirements)
      ? raw.nonFunctionalRequirements
          .filter((n) => n && n.description)
          .map((n) => ({
            category: String(n.category || 'Quality').trim(),
            description: String(n.description || '').trim(),
            metric: String(n.metric || 'To be confirmed').trim(),
          }))
      : [],
    recommendations,
    frontendArchitecture: String(raw.frontendArchitecture || '').trim(),
    backendArchitecture: String(raw.backendArchitecture || '').trim(),
    databaseNotes: String(raw.databaseNotes || '').trim(),
    apiIntegrationsNotes: String(raw.apiIntegrationsNotes || '').trim(),
    authenticationRequirements: String(raw.authenticationRequirements || '').trim(),
    securityRequirements: asStringArray(raw.securityRequirements),
    systemArchitecture: String(raw.systemArchitecture || '').trim(),
    hardwareRequirements: String(raw.hardwareRequirements || '').trim(),
    softwareRequirements: String(raw.softwareRequirements || '').trim(),
    networkRequirements: String(raw.networkRequirements || 'Broadband internet connection with HTTPS/TLS 1.2+ support.').trim(),
    browserSupport: String(raw.browserSupport || 'Latest versions of Chrome, Edge, Firefox, and Safari.').trim(),
    operatingSystems: String(raw.operatingSystems || 'Windows, macOS, Linux, iOS, and Android.').trim(),
    deploymentSummary: String(raw.deploymentSummary || '').trim(),
    futureEnhancements: asStringArray(raw.futureEnhancements),
    assumptions: asStringArray(raw.assumptions),
    conflictsDetected: asStringArray(raw.conflictsDetected),
    followUpQuestions: asStringArray(raw.followUpQuestions),
  };
}

function offlineAnalyzeFullProject(input: FullProjectIdeaInput): FullProjectAnalysis {
  const combined = `${input.projectName} ${input.description} ${input.mainPurpose || ''} ${input.additionalInfo || ''}`.toLowerCase();
  const isFood = /food|restaurant|delivery|menu|meal|order/.test(combined);
  const isCollege = /college|school|student|teacher|attendance|grade|campus|university|exam/.test(combined);
  const isMobile = /mobile|android|ios|app only|phone/.test(combined);
  const isData = /ai|ml|machine learning|analytics|prediction|data science|python|recommend/.test(combined);
  const isEcommerce = /shop|store|ecommerce|e-commerce|cart|product|sell|buy/.test(combined);

  const audience = [...input.targetUsers.filter((u) => u !== 'Other'), input.otherUser || '']
    .filter(Boolean)
    .join(', ');

  const projectName = input.projectName.trim() || 'New Software Project';

  if (isFood) {
    return normalizeFullAnalysis(
      {
        projectName,
        projectType: 'Web & Mobile Application',
        category: 'Food Delivery & Marketplace',
        overview: `[Demo Mode] A multi-role food ordering and delivery platform enabling customers to browse restaurants, place orders, pay securely, and track deliveries in real time.`,
        purpose: input.mainPurpose || 'Connect customers with local restaurants through reliable online ordering and delivery tracking.',
        problemsSolved: 'Eliminates manual phone orders, unclear delivery ETAs, and fragmented order tracking.',
        expectedOutcomes: 'Faster order placement, transparent delivery updates, and simplified menu management for restaurants.',
        objectives: [
          'Allow customers to discover menus, place orders, and pay online smoothly.',
          'Give restaurants a simple dashboard to manage menus and incoming orders.',
          'Provide live delivery status updates for customers and couriers.',
        ],
        scopeIncluded: [
          'Customer browsing, search, cart, checkout, and order tracking',
          'Restaurant owner menu management and order status updates',
          'Delivery partner assignment and status updates',
          'Administrator dashboard for restaurants, users, and payouts',
        ],
        scopeExcluded: [
          'Autonomous drone or third-party fleet hardware integration',
          'Full accounting/tax filing automation',
        ],
        targetAudience: audience || 'Customers, Restaurant Owners, Delivery Partners, Administrators',
        userRoles: [
          { name: 'Customer', responsibilities: 'Browse menus, order food, pay online, track orders, and submit reviews.', permissions: 'Read menus; create/view own orders and reviews.' },
          { name: 'Restaurant Owner', responsibilities: 'Maintain menu items, pricing, availability, and prepare orders.', permissions: 'Manage own restaurant profile, menu, and incoming orders.' },
          { name: 'Delivery Partner', responsibilities: 'Accept delivery tasks and update pickup/drop-off status.', permissions: 'View assigned deliveries and update delivery progress.' },
          { name: 'Administrator', responsibilities: 'Verify restaurants, moderate reviews, and manage platform operations.', permissions: 'Full read/write access across users, orders, and settings.' },
        ],
        mainFeatures: [
          'User registration and login',
          'Restaurant listing and food search',
          'Menu management',
          'Shopping cart and checkout',
          'Online payment integration',
          'Live order tracking',
          'Delivery assignment dashboard',
          'Ratings and reviews',
          'Admin management panel',
        ],
        functionalRequirements: [
          { title: 'User Registration and Login', description: 'The system shall allow customers, restaurants, and couriers to create accounts and sign in securely.', priority: 'High', userRole: 'All Users', expectedResult: 'Authenticated users reach their role-specific dashboard.' },
          { title: 'Restaurant Listing and Search', description: 'The system shall allow customers to browse restaurants and filter dishes by cuisine, price, and rating.', priority: 'High', userRole: 'Customer', expectedResult: 'Matching restaurants and menu items display accurately.' },
          { title: 'Menu Management', description: 'The system shall allow restaurant owners to add, edit, disable, or remove menu items with prices and photos.', priority: 'High', userRole: 'Restaurant Owner', expectedResult: 'Menu updates appear immediately to customers.' },
          { title: 'Cart and Order Placement', description: 'The system shall let customers add dishes to a cart, confirm delivery address, and place an order.', priority: 'High', userRole: 'Customer', expectedResult: 'Order is saved with a unique ID and confirmed total.' },
          { title: 'Online Payment Processing', description: 'The system shall process payments through a payment gateway and store only transaction references.', priority: 'High', userRole: 'Customer', expectedResult: 'Order moves to Confirmed upon payment approval or reports failure cleanly.' },
          { title: 'Order Status Tracking', description: 'The system shall display real-time order states (Placed, Preparing, Out for Delivery, Delivered).', priority: 'High', userRole: 'Customer', expectedResult: 'Status changes reflect automatically for the customer.' },
          { title: 'Ratings and Reviews', description: 'The system shall allow customers to rate delivered orders and leave feedback.', priority: 'Low', userRole: 'Customer', expectedResult: 'Average ratings update accurately on the restaurant page.' },
        ],
        nonFunctionalRequirements: [
          { category: 'Performance', description: 'Search and menu pages load reliably during meal-time peaks.', metric: '95% of API calls complete in under 400 ms.' },
          { category: 'Security', description: 'All payment data goes through a PCI-compliant provider; passwords use strong hashing.', metric: 'TLS 1.2+ and zero raw card storage.' },
          { category: 'Reliability', description: 'Order records and payment webhooks handle retries without creating duplicate orders.', metric: '99.5% monthly uptime target.' },
          { category: 'Usability', description: 'Mobile-first checkout takes minimal taps with clear error states.', metric: 'Checkout completes in 4 steps or fewer.' },
        ],
        recommendations: [
          { layer: 'Frontend', technology: 'React + Tailwind CSS', purpose: 'Builds fast, responsive web screens for customers, restaurants, and admins.', whySelected: 'Easy to build interactive carts, live status updates, and mobile-friendly menus from one codebase.', essential: 'Essential', simplerAlternative: 'Next.js or a no-code ordering builder for a tiny single-restaurant MVP.' },
          { layer: 'Backend', technology: 'Node.js + Express', purpose: 'Handles orders, user permissions, webhooks, and real-time order updates.', whySelected: 'Well-suited for I/O-heavy ordering apps and shares JavaScript/TypeScript with the frontend.', essential: 'Essential', simplerAlternative: 'Firebase Cloud Functions or Supabase Edge Functions.' },
          { layer: 'Database', technology: 'PostgreSQL', purpose: 'Stores users, restaurants, menus, orders, and payment references safely.', whySelected: 'Orders and payments need strong relational consistency so totals and statuses never drift.', essential: 'Essential', simplerAlternative: 'SQLite for a small student prototype.' },
          { layer: 'Authentication', technology: 'JWT / Secure Session Auth', purpose: 'Keeps customers, restaurant owners, couriers, and admins separated by role.', whySelected: 'Prevents unauthorized access to orders or payout data.', essential: 'Essential', simplerAlternative: 'Firebase Auth or Clerk for faster setup.' },
          { layer: 'APIs & Integrations', technology: 'Payment Gateway + Maps API + Email/SMS Notifications', purpose: 'Handles online checkout, delivery addresses/routes, and status alerts.', whySelected: 'Reuses proven services instead of building billing or mapping from scratch.', essential: 'Optional', simplerAlternative: 'Start with Cash on Delivery and email receipts for an initial MVP.' },
          { layer: 'Hosting & Deployment', technology: 'Cloud Run / Render + Managed PostgreSQL', purpose: 'Runs the app online with automatic HTTPS and backups.', whySelected: 'Minimal server maintenance while supporting real traffic growth.', essential: 'Essential', simplerAlternative: 'Railway or Fly.io all-in-one hosting.' },
        ],
        frontendArchitecture: 'Component-based responsive web app with separate views for Customers, Restaurant Owners, Delivery Partners, and Admins.',
        backendArchitecture: 'Layered REST API (routes, controllers, services, database access) with real-time order status updates via WebSockets or Server-Sent Events.',
        databaseNotes: 'Relational tables for users, restaurants, menu_items, orders, order_items, deliveries, payments, and reviews with foreign-key integrity.',
        apiIntegrationsNotes: 'Recommended integrations: Stripe/Razorpay for payments, Google Maps for location/ETA, and SendGrid/Twilio for order notifications.',
        authenticationRequirements: 'Email/password sign-in with role-based access control (Customer, Restaurant Owner, Delivery Partner, Admin), password hashing, and session expiration.',
        securityRequirements: [
          'Enforce HTTPS/TLS for every request.',
          'Validate every price and total on the server—never trust client-submitted order amounts.',
          'Verify payment gateway webhook signatures before marking orders paid.',
          'Enforce role-based permissions on every restaurant, delivery, and admin route.',
        ],
        systemArchitecture: 'Client (React SPA) → HTTPS API Gateway (Node.js/Express) → Relational Database (PostgreSQL) + External Services (Payment Gateway, Maps API, Notifications).',
        hardwareRequirements: 'Client: any smartphone or laptop with 2 GB+ RAM. Server: 2 vCPU, 2–4 GB RAM starting tier.',
        softwareRequirements: 'Node.js 20+, PostgreSQL 15+, modern browser.',
        deploymentSummary: 'Deploy frontend and backend via managed containers (e.g., Cloud Run/Render) with managed PostgreSQL automated daily backups.',
        futureEnhancements: ['Native mobile apps (React Native / Flutter)', 'Loyalty points and promo coupons', 'AI dish recommendations'],
        assumptions: [
          'Demo Mode Analysis: generated using local rule templates because Live AI was not active.',
          'Delivery pricing, commission rates, and payment providers require stakeholder confirmation.',
        ],
        conflictsDetected: [],
        followUpQuestions: [
          'Will you support only one restaurant or multiple independent restaurants?',
          'Do you need online payments at launch or is Cash on Delivery enough for version 1?',
        ],
      },
      input
    );
  }

  if (isCollege) {
    return normalizeFullAnalysis(
      {
        projectName,
        projectType: 'Web Application',
        category: 'Education & Campus Management',
        overview: `[Demo Mode] A centralized academic portal helping students, teachers, and administrators manage attendance, grades, courses, timetables, and notices in one place.`,
        purpose: input.mainPurpose || 'Replace manual spreadsheets and paper registers with one reliable college portal.',
        problemsSolved: 'Reduces attendance errors, delays in publishing grades, and missed campus announcements.',
        expectedOutcomes: 'Accurate academic records, instant student visibility into performance, and faster admin reporting.',
        objectives: [
          'Digitize student enrollment, attendance, and grade records.',
          'Give students real-time access to schedules, grades, and notices.',
          'Reduce manual paperwork for faculty and administrators.',
        ],
        scopeIncluded: [
          'Role-based login for students, teachers, and admins',
          'Course, class, and student enrollment management',
          'Daily attendance tracking and percentage alerts',
          'Exam marks, grade reports, and campus notices',
        ],
        scopeExcluded: [
          'Biometric hardware attendance terminals (phase 2)',
          'Full payroll/HR accounting suite',
        ],
        targetAudience: audience || 'Students, Teachers, Administrators',
        userRoles: [
          { name: 'Administrator', responsibilities: 'Manage departments, courses, faculty, students, and academic calendars.', permissions: 'Full system access and report exports.' },
          { name: 'Teacher', responsibilities: 'Record attendance, enter exam marks, and post class notices.', permissions: 'Read/write assigned courses only.' },
          { name: 'Student', responsibilities: 'View timetable, attendance percentage, grades, and announcements.', permissions: 'Read-only access to personal academic records.' },
        ],
        mainFeatures: [
          'Role-based authentication',
          'Student and faculty directory',
          'Attendance tracking & low-attendance alerts',
          'Grades & report card exports',
          'Course & timetable management',
          'Campus notices & announcements',
        ],
        functionalRequirements: [
          { title: 'Role-Based Login', description: 'The system shall authenticate students, teachers, and administrators with role-restricted dashboards.', priority: 'High', userRole: 'All Users', expectedResult: 'Each user only views authorized records.' },
          { title: 'Attendance Marking', description: 'The system shall allow teachers to mark Present, Absent, or Late for each student in a class session.', priority: 'High', userRole: 'Teacher', expectedResult: 'Attendance percentages recalculate automatically.' },
          { title: 'Grades & Marks Entry', description: 'The system shall let teachers submit subject marks and automatically compute totals and grades.', priority: 'High', userRole: 'Teacher', expectedResult: 'Published grades appear on student portals.' },
          { title: 'Announcements Board', description: 'The system shall allow administrators and teachers to post targeted notices to classes or the whole campus.', priority: 'Medium', userRole: 'Administrator', expectedResult: 'Students see new notices on their dashboard.' },
          { title: 'Report Export', description: 'The system shall allow administrators to export attendance and grade summaries as PDF or CSV.', priority: 'Medium', userRole: 'Administrator', expectedResult: 'Exported files match selected class and date filters.' },
        ],
        nonFunctionalRequirements: [
          { category: 'Security', description: 'Protect student academic records with strict role checks and encrypted transport.', metric: 'Zero unauthorized access to another student’s grades.' },
          { category: 'Performance', description: 'Attendance marking and report views load smoothly during exam result releases.', metric: 'Page responses under 500 ms for 95% of requests.' },
          { category: 'Usability', description: 'Simple layout that works comfortably on both phones and desktops.', metric: 'Teachers can mark a class of 60 students in under 60 seconds.' },
          { category: 'Reliability', description: 'Protect semester records with automated backups.', metric: 'Daily encrypted database backups.' },
        ],
        recommendations: [
          { layer: 'Frontend', technology: 'React + Tailwind CSS', purpose: 'Clean dashboards for students, teachers, and administrators.', whySelected: 'Makes data tables, attendance forms, and grade views quick and mobile-friendly.', essential: 'Essential', simplerAlternative: 'Server-rendered templates (Django/Rails) if building solo.' },
          { layer: 'Backend', technology: 'Node.js + Express', purpose: 'Manages roles, attendance rules, grade calculations, and PDF exports.', whySelected: 'Lightweight, beginner-friendly, and easy to deploy for academic projects.', essential: 'Essential', simplerAlternative: 'Django (Python) for built-in admin screens.' },
          { layer: 'Database', technology: 'PostgreSQL', purpose: 'Relates students, classes, subjects, attendance logs, and marks cleanly.', whySelected: 'Academic records are highly relational and require strong accuracy.', essential: 'Essential', simplerAlternative: 'SQLite for a single-semester local classroom project.' },
          { layer: 'Authentication', technology: 'Secure Session / JWT Auth', purpose: 'Separates student, teacher, and administrator permissions strictly.', whySelected: 'Prevents unauthorized grade edits or data exposure.', essential: 'Essential', simplerAlternative: 'Institutional Google/Microsoft SSO if your college already uses it.' },
          { layer: 'APIs & Integrations', technology: 'Email Service (e.g., SMTP / Resend)', purpose: 'Sends password resets, low-attendance alerts, and result notices.', whySelected: 'Keeps communication timely with minimal setup.', essential: 'Optional', simplerAlternative: 'In-app notices only for version 1.' },
          { layer: 'Hosting & Deployment', technology: 'Render / Cloud Run + Managed PostgreSQL', purpose: 'Keeps the portal accessible online with HTTPS.', whySelected: 'Easy deployment without managing raw Linux servers.', essential: 'Essential', simplerAlternative: 'Local campus server or SQLite single-container deployment.' },
        ],
        frontendArchitecture: 'Role-aware React interface with clean navigation for Student, Teacher, and Admin portals.',
        backendArchitecture: 'RESTful Express API with role-verification middleware protecting every academic route.',
        databaseNotes: 'Normalized relational schema: users, departments, courses, enrollments, attendance_records, exams, grades, notices.',
        apiIntegrationsNotes: 'Optional email notifications for attendance warnings and fee reminders.',
        authenticationRequirements: 'Secure login with hashed passwords, role-based guards, and password reset flow.',
        securityRequirements: [
          'Verify teacher assignment before permitting attendance or grade edits.',
          'Encrypt all traffic with HTTPS.',
          'Log grade modifications with timestamp and editor ID.',
        ],
        systemArchitecture: 'Browser (React) → HTTPS REST API (Express) → Relational DB (PostgreSQL) + Optional Email Service.',
        hardwareRequirements: 'Client: standard laptop or smartphone. Server: 1–2 vCPU, 2 GB RAM.',
        softwareRequirements: 'Node.js 20+, PostgreSQL 15+, modern browser.',
        deploymentSummary: 'Managed web hosting with automated daily database backups and HTTPS.',
        futureEnhancements: ['Online fee payments', 'Parent progress portal', 'Mobile push notifications'],
        assumptions: [
          'Demo Mode Analysis: generated using local rule templates because Live AI was not active.',
          'Exact grading scales (percentage/GPA) should be confirmed with the institution.',
        ],
        conflictsDetected: [],
        followUpQuestions: [
          'Do you need online fee payments in the first version?',
          'Should parents also have their own login to view student progress?',
        ],
      },
      input
    );
  }

  // General adaptive fallback based on project traits
  const recs: Array<Omit<TechRecommendationItem, 'id'>> = [
    {
      layer: 'Frontend',
      technology: isMobile ? 'React Native (Expo)' : 'React + Tailwind CSS',
      purpose: isMobile ? 'Builds both iOS and Android apps from one codebase.' : 'Creates a fast, responsive web interface for desktop and mobile.',
      whySelected: isMobile ? 'Ideal for mobile-first ideas without building two separate native apps.' : 'Easy to maintain, widely supported, and clean for modern dashboards and forms.',
      essential: 'Essential',
      simplerAlternative: isMobile ? 'Responsive web app (PWA) for faster initial launch.' : 'Simple HTML/CSS or a low-code builder for static sites.',
    },
    {
      layer: 'Backend',
      technology: isData ? 'Python + FastAPI' : 'Node.js + Express',
      purpose: isData ? 'Serves API endpoints and integrates cleanly with Python data/AI tools.' : 'Runs application logic, user access checks, and API routes.',
      whySelected: isData ? 'Python offers the strongest ecosystem for analytics, ML, and automation.' : 'Lightweight, fast to build, and pairs seamlessly with JavaScript frontends.',
      essential: 'Essential',
      simplerAlternative: 'Supabase / Firebase serverless backend to skip writing custom server code.',
    },
    {
      layer: 'Database',
      technology: isEcommerce ? 'PostgreSQL' : 'PostgreSQL (or SQLite for MVP)',
      purpose: 'Stores users, core records, and relationships reliably.',
      whySelected: isEcommerce ? 'Transactional apps need strong accuracy for orders, stock, and totals.' : 'Dependable structured storage that works well for most applications without extra complexity.',
      essential: 'Essential',
      simplerAlternative: 'SQLite for a small single-server prototype or Firestore for simple real-time sync.',
    },
    {
      layer: 'Authentication',
      technology: 'Secure Session / JWT Auth',
      purpose: 'Protects user accounts and enforces role permissions.',
      whySelected: 'Simple industry-standard protection for login and private user data.',
      essential: 'Essential',
      simplerAlternative: 'Managed auth (Firebase Auth / Clerk) if you want prebuilt login screens.',
    },
    ...(isEcommerce
      ? [
          {
            layer: 'APIs & Integrations',
            technology: 'Payment Gateway (e.g., Stripe / Razorpay)',
            purpose: 'Processes online payments securely without handling raw card details.',
            whySelected: 'Avoids complex PCI compliance while supporting cards and wallets.',
            essential: 'Essential' as const,
            simplerAlternative: 'Manual invoicing or Cash on Delivery during initial testing.',
          },
        ]
      : [
          {
            layer: 'APIs & Integrations',
            technology: 'Email Notification Service (SMTP / Resend)',
            purpose: 'Sends password resets, confirmations, and key alerts.',
            whySelected: 'Adds reliable user communication with minimal maintenance.',
            essential: 'Optional' as const,
            simplerAlternative: 'In-app alerts only for version 1.',
          },
        ]),
    {
      layer: 'Hosting & Deployment',
      technology: 'Cloud Run / Render + Managed Database',
      purpose: 'Publishes your app securely on the web with automatic HTTPS.',
      whySelected: 'Low maintenance for students and small teams, scaling cleanly when usage grows.',
      essential: 'Essential',
      simplerAlternative: 'Vercel / Netlify for frontend-heavy sites.',
    },
  ];

  const roles = (input.targetUsers.filter((u) => u !== 'Other').length > 0
    ? input.targetUsers.filter((u) => u !== 'Other')
    : ['Administrator', 'Primary User']
  ).map((roleName) => ({
    name: roleName,
    responsibilities:
      roleName === 'Administrators' || roleName === 'Administrator'
        ? 'Manage users, system settings, and reports.'
        : `Use core workflows designed for ${roleName.toLowerCase()}.`,
    permissions:
      roleName === 'Administrators' || roleName === 'Administrator'
        ? 'Full read/write access and configuration rights.'
        : 'Access and manage permitted personal or assigned records.',
  }));

  if (input.otherUser?.trim()) {
    roles.push({
      name: input.otherUser.trim(),
      responsibilities: 'Perform specialized workflows defined for this user group.',
      permissions: 'Scoped access matching assigned duties.',
    });
  }

  return normalizeFullAnalysis(
    {
      projectName,
      projectType: isMobile ? 'Mobile Application' : 'Web Application',
      category: isEcommerce ? 'E-Commerce' : isData ? 'Data & AI Application' : 'General Software Application',
      overview: `[Demo Mode] ${input.description.trim()}`,
      purpose: input.mainPurpose?.trim() || `Deliver a reliable, beginner-friendly software solution for ${projectName}.`,
      problemsSolved: 'Replaces manual tracking and disconnected tools with one structured workflow.',
      expectedOutcomes: 'Faster task completion, cleaner record management, and clear status visibility.',
      objectives: [
        `Deliver the core features described for ${projectName}.`,
        'Ensure users only access features and data allowed for their role.',
        'Provide clear search, filtering, and exportable summaries.',
      ],
      scopeIncluded: [
        'User authentication and role-based access control',
        'Core record creation, editing, search, and filtering',
        'Status dashboard and downloadable reports',
      ],
      scopeExcluded: ['Legacy hardware integrations', 'Unrequested third-party ERP migrations'],
      targetAudience: audience || 'Primary application users and administrators',
      userRoles: roles,
      mainFeatures: [
        'Secure login and role access',
        'Core data management dashboard',
        'Search and filtering',
        'Activity history & notifications',
        'PDF / CSV report exports',
      ],
      functionalRequirements: [
        { title: 'User Authentication', description: 'The system shall allow authorized users to register, sign in, and sign out securely.', priority: 'High', userRole: 'All Users', expectedResult: 'Valid credentials grant access; invalid attempts display a clear error.' },
        { title: 'Core Record Management', description: `The system shall allow users to create, view, edit, and archive primary items in ${projectName}.`, priority: 'High', userRole: roles[0]?.name || 'Primary User', expectedResult: 'Validated records persist with creation and update timestamps.' },
        { title: 'Search and Filter', description: 'The system shall support keyword search and status filters across saved records.', priority: 'Medium', userRole: 'All Users', expectedResult: 'Results match active criteria accurately.' },
        { title: 'Summary Export', description: 'The system shall allow administrators to export summary reports as PDF or CSV.', priority: 'Low', userRole: 'Administrator', expectedResult: 'Exported file reflects current filtered records.' },
      ],
      nonFunctionalRequirements: [
        { category: 'Security', description: 'Encrypt network traffic and enforce role checks on all server actions.', metric: 'TLS 1.2+ and zero unauthorized mutations.' },
        { category: 'Performance', description: 'Core pages and searches respond promptly under typical usage.', metric: '95th percentile response under 500 ms.' },
        { category: 'Usability', description: 'Clear navigation suitable for non-technical users on phone or desktop.', metric: 'Primary workflows complete in 3 clicks or fewer.' },
        { category: 'Reliability', description: 'Automated backups protect saved records from data loss.', metric: 'Daily backup with clear error recovery.' },
      ],
      recommendations: recs,
      frontendArchitecture: isMobile
        ? 'Single cross-platform mobile codebase organized by feature screens and shared components.'
        : 'Responsive component-based web app with clean navigation and accessible forms.',
      backendArchitecture: 'Modular REST API separating routing, business rules, and database access.',
      databaseNotes: 'Relational tables with proper primary/foreign keys, timestamps, and input validation.',
      apiIntegrationsNotes: isEcommerce
        ? 'Payment gateway API for secure checkout plus email confirmation service.'
        : 'Optional email notification API for alerts and account recovery.',
      authenticationRequirements: 'Hashed passwords, session expiration, and server-side role verification.',
      securityRequirements: [
        'Use HTTPS for all communication.',
        'Validate and sanitize every user input on the server.',
        'Enforce role-based permissions on every protected action.',
      ],
      systemArchitecture: `Client (${isMobile ? 'React Native' : 'React'}) → HTTPS API (${isData ? 'FastAPI' : 'Express'}) → Database (${isEcommerce ? 'PostgreSQL' : 'PostgreSQL / SQLite'}).`,
      hardwareRequirements: 'Client: modern phone or computer with 2 GB+ RAM. Server: 1–2 vCPU, 2 GB RAM.',
      softwareRequirements: isData ? 'Python 3.11+, PostgreSQL 15+, modern browser.' : 'Node.js 20+, PostgreSQL 15+, modern browser.',
      deploymentSummary: 'Managed container hosting with HTTPS and automated database backups.',
      futureEnhancements: ['Mobile push notifications', 'Advanced analytics charts', 'Third-party calendar/app integrations'],
      assumptions: [
        'Demo Mode Analysis: generated using local rule templates because Live AI was not active.',
        'Confirm exact user counts, budget, and any compliance requirements before development.',
      ],
      conflictsDetected: [],
      followUpQuestions: [
        'Will this launch for a small team first or the general public?',
        'Do you need online payments or external app integrations in version 1?',
      ],
    },
    input
  );
}

export async function analyzeFullProjectIdea(
  input: FullProjectIdeaInput,
  mode: AIMode
): Promise<{ result: FullProjectAnalysis; source: AIMode }> {
  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 600));
    return { result: offlineAnalyzeFullProject(input), source: 'demo' };
  }
  const response = await postJson<{ result: Partial<FullProjectAnalysis> }>('/api/ai/analyze-project-full', input);
  return { result: normalizeFullAnalysis(response.result || {}, input), source: 'live' };
}

