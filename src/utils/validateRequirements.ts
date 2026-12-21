import type { ProjectData, ValidationIssue, ValidationReport } from '../types/srs';

const AMBIGUOUS_TERMS = [
  'fast',
  'quick',
  'quickly',
  'easy',
  'simple',
  'user-friendly',
  'intuitive',
  'seamless',
  'efficient',
  'robust',
  'scalable',
  'secure',
  'reliable',
  'flexible',
  'etc',
  'and so on',
  'as needed',
  'appropriate',
  'reasonable',
];

export function validateProjectRequirements(project: ProjectData): ValidationReport {
  const issues: ValidationIssue[] = [];
  const missingAreas: string[] = [];
  const ambiguousRequirements: Array<{ id: string; title: string; matchedTerms: string[] }> = [];

  let earned = 0;
  const maxPoints = 100;

  // Basic Info (15 pts)
  if (project.name.trim().length >= 3) earned += 5;
  else {
    missingAreas.push('Project Name');
    issues.push({
      id: 'basic-name',
      severity: 'error',
      category: 'Basic Information',
      message: 'Project name is missing or too short.',
      suggestion: 'Enter a clear, descriptive project title.',
      targetPath: '/projects/new',
    });
  }

  if (project.description.trim().length >= 30) earned += 10;
  else {
    missingAreas.push('Detailed Project Overview');
    issues.push({
      id: 'basic-desc',
      severity: 'warning',
      category: 'Basic Information',
      message: 'Project description is brief or missing.',
      suggestion: 'Summarize what the software does and who it serves in at least 2–3 sentences.',
      targetPath: '/projects/new',
    });
  }

  // Objectives (10 pts)
  if (project.objectives.purpose.trim().length >= 15) earned += 5;
  else {
    missingAreas.push('Project Purpose');
    issues.push({
      id: 'obj-purpose',
      severity: 'warning',
      category: 'Objectives',
      message: 'Main software purpose is not clearly stated.',
      suggestion: 'Define the primary objective the SRS will govern.',
      targetPath: '/projects/new',
    });
  }
  if (project.objectives.goals.filter((g) => g.trim()).length >= 2) earned += 5;
  else {
    issues.push({
      id: 'obj-goals',
      severity: 'info',
      category: 'Objectives',
      message: 'Fewer than two concrete project goals are listed.',
      suggestion: 'Add measurable project goals to guide acceptance criteria.',
      targetPath: '/projects/new',
    });
  }

  // User Roles (10 pts)
  if (project.userRoles.length >= 2) earned += 10;
  else if (project.userRoles.length === 1) {
    earned += 5;
    issues.push({
      id: 'roles-few',
      severity: 'info',
      category: 'User Roles',
      message: 'Only one user role is defined.',
      suggestion: 'Confirm whether administrators, reviewers, or guests also interact with the system.',
      targetPath: '/projects/new',
    });
  } else {
    missingAreas.push('User Roles');
    issues.push({
      id: 'roles-none',
      severity: 'error',
      category: 'User Roles',
      message: 'No user roles are defined.',
      suggestion: 'Define at least one primary actor and their responsibilities.',
      targetPath: '/projects/new',
    });
  }

  // Scope (10 pts)
  if (project.scope.included.filter((s) => s.trim()).length >= 2) earned += 6;
  else {
    missingAreas.push('In-Scope Features');
    issues.push({
      id: 'scope-in',
      severity: 'warning',
      category: 'Scope',
      message: 'Included features list is incomplete.',
      suggestion: 'List the specific capabilities included in this release.',
      targetPath: '/projects/new',
    });
  }
  if (project.scope.excluded.filter((s) => s.trim()).length >= 1) earned += 4;
  else {
    missingAreas.push('Out-of-Scope Boundaries');
    issues.push({
      id: 'scope-out',
      severity: 'info',
      category: 'Scope',
      message: 'No excluded features are documented.',
      suggestion: 'Document out-of-scope items to prevent scope creep.',
      targetPath: '/projects/new',
    });
  }

  // Functional Requirements (25 pts)
  const frCount = project.functionalRequirements.length;
  if (frCount >= 5) earned += 20;
  else if (frCount >= 3) earned += 14;
  else if (frCount >= 1) earned += 8;
  else {
    missingAreas.push('Functional Requirements');
    issues.push({
      id: 'fr-none',
      severity: 'error',
      category: 'Functional Requirements',
      message: 'No functional requirements have been added.',
      suggestion: 'Add core user workflows such as authentication, CRUD operations, search, or reporting.',
      targetPath: '/requirements',
    });
  }

  const frWithResults = project.functionalRequirements.filter((r) => r.expectedResult.trim().length >= 8).length;
  if (frCount > 0 && frWithResults === frCount) earned += 5;
  else if (frCount > 0) {
    earned += 2;
    issues.push({
      id: 'fr-results',
      severity: 'warning',
      category: 'Functional Requirements',
      message: `${frCount - frWithResults} functional requirement(s) lack expected results.`,
      suggestion: 'Add verifiable expected results to every functional requirement.',
      targetPath: '/requirements',
    });
  }

  // Ambiguity scan on FRs
  for (const fr of project.functionalRequirements) {
    const text = `${fr.title} ${fr.description} ${fr.expectedResult}`.toLowerCase();
    const matched = AMBIGUOUS_TERMS.filter((term) => {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
    });
    if (matched.length > 0 && !/\d+/.test(fr.description + fr.expectedResult)) {
      ambiguousRequirements.push({ id: fr.id, title: fr.title, matchedTerms: matched });
    }
  }
  if (ambiguousRequirements.length > 0) {
    issues.push({
      id: 'fr-ambiguous',
      severity: 'warning',
      category: 'Requirement Quality',
      message: `${ambiguousRequirements.length} requirement(s) contain vague terms without measurable targets.`,
      suggestion: 'Use SpecCraft AI to replace terms like "fast" or "secure" with testable criteria.',
      targetPath: '/ai-assistant',
    });
  }

  // Non-Functional Requirements (15 pts)
  const nfrCategories = new Set(project.nonFunctionalRequirements.map((n) => n.category.toLowerCase()));
  if (project.nonFunctionalRequirements.length >= 3) earned += 10;
  else if (project.nonFunctionalRequirements.length >= 1) earned += 5;
  else {
    missingAreas.push('Non-Functional Requirements');
    issues.push({
      id: 'nfr-none',
      severity: 'error',
      category: 'Non-Functional Requirements',
      message: 'No non-functional requirements are recorded.',
      suggestion: 'Add at least Security, Performance, and Reliability targets.',
      targetPath: '/requirements',
    });
  }

  if (nfrCategories.has('security')) earned += 3;
  else {
    missingAreas.push('Security Requirements');
    issues.push({
      id: 'nfr-sec',
      severity: 'warning',
      category: 'Security',
      message: 'Security requirements are not explicitly defined.',
      suggestion: 'Specify authentication, encryption, and access-control expectations.',
      targetPath: '/requirements',
    });
  }

  if (nfrCategories.has('performance')) earned += 2;
  else {
    missingAreas.push('Performance Benchmarks');
    issues.push({
      id: 'nfr-perf',
      severity: 'info',
      category: 'Performance',
      message: 'Performance targets are not yet quantified.',
      suggestion: 'Define expected response times or concurrent user capacity.',
      targetPath: '/requirements',
    });
  }

  // Error handling check
  const allReqText = [
    ...project.functionalRequirements.map((f) => `${f.title} ${f.description}`),
    ...project.nonFunctionalRequirements.map((n) => `${n.category} ${n.description}`),
  ]
    .join(' ')
    .toLowerCase();
  if (!/error|validation|invalid|fail|exception|fallback|retry/.test(allReqText)) {
    missingAreas.push('Error Handling & Validation');
    issues.push({
      id: 'error-handling',
      severity: 'info',
      category: 'Completeness',
      message: 'Error handling and input validation behavior are not explicitly addressed.',
      suggestion: 'Specify how invalid inputs, network failures, or unauthorized requests are handled.',
      targetPath: '/requirements',
    });
  }

  // Technical & Interfaces (15 pts)
  const techFilled = [project.technical.frontend, project.technical.backend, project.technical.database].filter(
    (v) => v.trim().length > 0
  ).length;
  if (techFilled >= 2) earned += 8;
  else if (techFilled === 1) earned += 4;
  else {
    missingAreas.push('Technical Stack');
    issues.push({
      id: 'tech-stack',
      severity: 'info',
      category: 'Technical Requirements',
      message: 'Core technical stack details are incomplete.',
      suggestion: 'Specify frontend, backend, database, or deployment platform preferences.',
      targetPath: '/requirements',
    });
  }

  const sysFilled = [project.system.hardware, project.system.software, project.system.browsers].filter(
    (v) => v.trim().length > 0
  ).length;
  if (sysFilled >= 1) earned += 4;

  const ifaceFilled = [
    project.interfaces.userInterface,
    project.interfaces.softwareInterface,
    project.interfaces.communicationInterface,
  ].filter((v) => v.trim().length > 0).length;
  if (ifaceFilled >= 1) earned += 3;
  else {
    missingAreas.push('External Interfaces');
    issues.push({
      id: 'iface-missing',
      severity: 'info',
      category: 'Interfaces',
      message: 'External interface requirements are empty.',
      suggestion: 'Describe user interface, API, and communication protocol expectations.',
      targetPath: '/requirements',
    });
  }

  const score = Math.min(maxPoints, Math.max(0, Math.round(earned)));
  return {
    score,
    issues,
    ambiguousRequirements,
    missingAreas,
  };
}
