import type { ProjectData, SRSDocument, SRSSection, SRSTable } from '../types/srs';
import { makeId } from './formatDate';
import { validateProjectRequirements } from './validateRequirements';

function buildBulletList(items: string[]): string {
  const clean = items.map((i) => i.trim()).filter(Boolean);
  if (clean.length === 0) return '';
  return clean.map((item) => `- ${item}`).join('\n');
}

export function generateSRSDocument(
  project: ProjectData,
  options?: {
    includeToc?: boolean;
    includeMissingNotes?: boolean;
    existingDocumentId?: string;
  }
): SRSDocument {
  const includeToc = options?.includeToc !== false;
  const includeMissingNotes = options?.includeMissingNotes !== false;
  const validation = validateProjectRequirements(project);
  const now = new Date().toISOString();

  const rawSections: Array<{
    title: string;
    content: string;
    tables: SRSTable[];
    origin: SRSSection['origin'];
    isEmptyNote?: boolean;
  }> = [];

  // Introduction
  const introParts: string[] = [];
  if (project.objectives.purpose.trim()) {
    introParts.push(`Purpose:\n${project.objectives.purpose.trim()}`);
  }
  introParts.push(
    `Document Conventions:\nRequirement identifiers follow structured prefixes: FR-XXX denotes functional requirements, NFR-XXX denotes non-functional quality requirements, and UC-XXX denotes operational use cases. Items labeled [AI-Suggested] or [Assumption] require stakeholder confirmation prior to baseline sign-off.`
  );
  if (project.targetAudience.trim()) {
    introParts.push(`Intended Audience:\n${project.targetAudience.trim()}`);
  } else {
    introParts.push(
      `Intended Audience:\n[Assumption] Intended readers include project sponsors, software developers, QA engineers, and end-user representatives.`
    );
  }
  if (project.description.trim()) {
    introParts.push(`Project Overview:\n${project.description.trim()}`);
  }
  rawSections.push({
    title: 'Introduction',
    content: introParts.join('\n\n'),
    tables: [],
    origin: 'confirmed',
  });

  // Overall Description
  const descParts: string[] = [];
  descParts.push(
    `Product Perspective:\n${project.name} is designed as a ${project.type || 'software application'} in the ${project.category || 'general software'} domain.`
  );
  if (project.objectives.problemsSolved.trim()) {
    descParts.push(`Problems Addressed:\n${project.objectives.problemsSolved.trim()}`);
  }
  if (project.objectives.goals.length > 0) {
    descParts.push(`Key Project Goals:\n${buildBulletList(project.objectives.goals)}`);
  }
  if (project.scope.included.length > 0) {
    descParts.push(`Product Functions (In Scope):\n${buildBulletList(project.scope.included)}`);
  }
  if (project.scope.excluded.length > 0) {
    descParts.push(`Explicit Exclusions (Out of Scope):\n${buildBulletList(project.scope.excluded)}`);
  }
  if (project.system.operatingSystems.trim() || project.technical.hosting.trim()) {
    descParts.push(
      `Operating Environment:\n${[
        project.system.operatingSystems ? `Operating Systems: ${project.system.operatingSystems}` : '',
        project.system.browsers ? `Supported Browsers: ${project.system.browsers}` : '',
        project.technical.hosting ? `Hosting Platform: ${project.technical.hosting}` : '',
      ]
        .filter(Boolean)
        .join('\n')}`
    );
  }
  if (project.scope.boundaries.trim() || project.scope.limitations.trim()) {
    descParts.push(
      `Design Constraints & Boundaries:\n${[project.scope.boundaries, project.scope.limitations]
        .filter((s) => s.trim())
        .join('\n')}`
    );
  }

  const roleTables: SRSTable[] = [];
  if (project.userRoles.length > 0) {
    roleTables.push({
      id: makeId('tbl'),
      caption: 'User Classes and Responsibilities',
      headers: ['Role', 'Responsibilities', 'Typical Activities'],
      rows: project.userRoles.map((r) => [
        r.name || 'Unnamed Role',
        r.responsibilities || 'Not specified',
        r.activities || 'Not specified',
      ]),
    });
  }

  rawSections.push({
    title: 'Overall Description',
    content: descParts.join('\n\n'),
    tables: roleTables,
    origin: 'confirmed',
  });

  // System Features
  if (project.scope.included.length > 0 || project.functionalRequirements.length > 0) {
    const featureBullets =
      project.scope.included.length > 0
        ? project.scope.included
        : project.functionalRequirements.map((r) => r.title);
    rawSections.push({
      title: 'System Features',
      content: `This release delivers the following core capabilities:\n\n${buildBulletList(featureBullets)}${
        project.objectives.expectedOutcomes.trim()
          ? `\n\nExpected Outcomes:\n${project.objectives.expectedOutcomes.trim()}`
          : ''
      }`,
      tables: [],
      origin: 'confirmed',
    });
  }

  // Functional Requirements
  if (project.functionalRequirements.length > 0) {
    const hasSuggested = project.functionalRequirements.some((f) => f.source === 'ai-suggested');
    rawSections.push({
      title: 'Functional Requirements',
      content: hasSuggested
        ? 'Confirmed functional behaviors are listed below. Entries tagged [AI-Suggested] should be reviewed and confirmed with stakeholders before implementation.'
        : 'Each functional requirement specifies a testable system behavior, assigned priority, primary actor, and expected result.',
      tables: [
        {
          id: makeId('tbl'),
          caption: 'Functional Requirements Specification',
          headers: ['Req ID', 'Title & Description', 'Role', 'Priority', 'Expected Result'],
          rows: project.functionalRequirements.map((fr) => [
            fr.id,
            `${fr.title}${fr.source === 'ai-suggested' ? ' [AI-Suggested]' : ''}: ${fr.description}`,
            fr.userRole || 'All Users',
            fr.priority,
            fr.expectedResult || 'To be confirmed',
          ]),
        },
      ],
      origin: hasSuggested ? 'ai-suggested' : 'confirmed',
    });
  } else if (includeMissingNotes) {
    rawSections.push({
      title: 'Functional Requirements',
      content:
        'No functional requirements have been captured yet. Add functional requirements in the Requirements workspace and regenerate this section to populate a complete specification table.',
      tables: [],
      origin: 'assumption',
      isEmptyNote: true,
    });
  }

  // Non-Functional Requirements
  if (project.nonFunctionalRequirements.length > 0) {
    const hasSuggested = project.nonFunctionalRequirements.some((n) => n.source === 'ai-suggested');
    rawSections.push({
      title: 'Non-Functional Requirements',
      content:
        'Quality attributes governing system performance, security, reliability, usability, maintainability, and scalability.',
      tables: [
        {
          id: makeId('tbl'),
          caption: 'Quality Attributes & Measurable Targets',
          headers: ['Req ID', 'Category', 'Requirement Description', 'Target Metric'],
          rows: project.nonFunctionalRequirements.map((nfr) => [
            nfr.id,
            nfr.category,
            `${nfr.description}${nfr.source === 'ai-suggested' ? ' [AI-Suggested]' : ''}`,
            nfr.metric || 'To be defined',
          ]),
        },
      ],
      origin: hasSuggested ? 'ai-suggested' : 'confirmed',
    });
  } else if (includeMissingNotes) {
    rawSections.push({
      title: 'Non-Functional Requirements',
      content:
        'No non-functional requirements have been specified yet. Add performance, security, availability, and usability benchmarks to make this document implementation-ready.',
      tables: [],
      origin: 'assumption',
      isEmptyNote: true,
    });
  }

  // External Interface Requirements
  const ifaceEntries = [
    ['User Interfaces', project.interfaces.userInterface],
    ['Hardware Interfaces', project.interfaces.hardwareInterface],
    ['Software Interfaces', project.interfaces.softwareInterface],
    ['Communication Interfaces', project.interfaces.communicationInterface],
  ].filter(([, val]) => val.trim().length > 0);

  if (ifaceEntries.length > 0) {
    rawSections.push({
      title: 'External Interface Requirements',
      content: ifaceEntries.map(([label, val]) => `${label}:\n${val.trim()}`).join('\n\n'),
      tables: [],
      origin: 'confirmed',
    });
  }

  // Recommended Technology Stack & Architecture sections
  const arch = project.architecture;
  if (arch && arch.recommendations.length > 0) {
    rawSections.push({
      title: 'Recommended Technology Stack',
      content: `${
        arch.source === 'demo'
          ? '[Demo Mode Recommendation] '
          : '[AI-Suggested] '
      }The technologies below were selected based on the project scope and requirements. These are recommended options—not mandatory constraints—and simpler alternatives are provided for smaller MVPs.`,
      tables: [
        {
          id: makeId('tbl'),
          caption: 'Technology Stack Recommendations & Rationale',
          headers: ['Layer', 'Recommended Technology', 'Purpose', 'Why Selected', 'Priority', 'Simpler Alternative'],
          rows: arch.recommendations.map((rec) => [
            rec.layer,
            rec.technology,
            rec.purpose,
            rec.whySelected,
            rec.essential,
            rec.simplerAlternative || '—',
          ]),
        },
      ],
      origin: 'ai-suggested',
    });
  }

  if (arch?.frontendArchitecture.trim()) {
    rawSections.push({
      title: 'Frontend Architecture',
      content: arch.frontendArchitecture.trim(),
      tables: [],
      origin: 'ai-suggested',
    });
  }

  if (arch?.backendArchitecture.trim()) {
    rawSections.push({
      title: 'Backend Architecture',
      content: arch.backendArchitecture.trim(),
      tables: [],
      origin: 'ai-suggested',
    });
  }

  if (arch?.databaseNotes.trim()) {
    rawSections.push({
      title: 'Database Requirements',
      content: `${project.technical.database ? `Recommended Database: ${project.technical.database}\n\n` : ''}${arch.databaseNotes.trim()}`,
      tables: [],
      origin: 'ai-suggested',
    });
  }

  if (arch?.apiIntegrationsNotes.trim() || project.technical.externalApis.trim()) {
    rawSections.push({
      title: 'API and Integration Requirements',
      content: [
        project.technical.externalApis ? `Suggested APIs: ${project.technical.externalApis}` : '',
        arch?.apiIntegrationsNotes || '',
        project.technical.integrations ? `Integrations: ${project.technical.integrations}` : '',
      ]
        .filter((s) => s.trim())
        .join('\n\n'),
      tables: [],
      origin: 'ai-suggested',
    });
  }

  if (arch?.systemArchitecture.trim()) {
    rawSections.push({
      title: 'System Architecture',
      content: `${arch.systemArchitecture.trim()}${
        arch.deploymentSummary.trim() ? `\n\nDeployment & Hosting:\n${arch.deploymentSummary.trim()}` : ''
      }`,
      tables: [],
      origin: 'ai-suggested',
    });
  }

  // System & Technical Requirements
  const techRows = [
    ['Frontend', project.technical.frontend],
    ['Backend', project.technical.backend],
    ['Database', project.technical.database],
    ['Hosting Platform', project.technical.hosting],
    ['Languages', project.technical.languages],
    ['External APIs', project.technical.externalApis],
    ['Integrations', project.technical.integrations],
    ['Hardware', project.system.hardware],
    ['Software Stack', project.system.software],
    ['Network', project.system.network],
    ['Browser Support', project.system.browsers],
    ['Operating Systems', project.system.operatingSystems],
  ].filter(([, val]) => val.trim().length > 0);

  if (techRows.length > 0) {
    rawSections.push({
      title: 'Hardware and Software Requirements',
      content: 'Baseline hardware, software, network, and platform environment supporting deployment and operations.',
      tables: [
        {
          id: makeId('tbl'),
          caption: 'Technical & Environment Matrix',
          headers: ['Layer / Aspect', 'Specification'],
          rows: techRows,
        },
      ],
      origin: arch ? 'ai-suggested' : 'confirmed',
    });
  }

  // Use Cases derived from top functional requirements
  const highPriority = project.functionalRequirements.slice(0, 6);
  if (highPriority.length > 0) {
    rawSections.push({
      title: 'Use Cases',
      content:
        'Structured operational flows generated directly from the defined functional requirements. Alternative flows and failure conditions should be verified during engineering design.',
      tables: [
        {
          id: makeId('tbl'),
          caption: 'Primary Use Case Specifications',
          headers: ['Use Case ID', 'Actor', 'Preconditions', 'Main Flow & Postconditions', 'Alternative Flow'],
          rows: highPriority.map((fr, idx) => [
            `UC-${String(idx + 1).padStart(3, '0')}`,
            fr.userRole || 'Authenticated User',
            `Actor has valid access rights and system services are operational.`,
            `1. Actor initiates "${fr.title}".\n2. System executes: ${fr.description}\nPostcondition: ${fr.expectedResult || 'Requested state change is saved and confirmed.'}`,
            'If validation fails or permission is denied, the system displays a clear error message and leaves existing data unchanged.',
          ]),
        },
      ],
      origin: 'assumption',
    });
  }

  // Data Requirements
  if (project.technical.database.trim() || project.functionalRequirements.length > 0) {
    rawSections.push({
      title: 'Data Requirements',
      content: `${
        project.technical.database.trim()
          ? `Primary Storage:\nStructured records will be persisted using ${project.technical.database.trim()}.`
          : '[Assumption] Data persistence schema and backup retention schedule are pending architecture confirmation.'
      }\n\nData Integrity & Retention:\n- All primary entities must preserve creation and last-modified timestamps.\n- Input validation must occur prior to committing changes to storage.\n- Audit history and backup policies should match organizational compliance requirements.`,
      tables: [],
      origin: 'assumption',
    });
  }

  // Security Requirements
  const securityNfrs = project.nonFunctionalRequirements.filter((n) =>
    /security|auth|encrypt|access|privacy/i.test(`${n.category} ${n.description}`)
  );
  const archSecurityItems = arch?.securityRequirements.filter((s) => s.trim()) || [];
  if (securityNfrs.length > 0 || archSecurityItems.length > 0 || arch?.authenticationRequirements.trim()) {
    const secParts: string[] = [];
    if (arch?.authenticationRequirements.trim()) {
      secParts.push(`Authentication & Authorization:\n${arch.authenticationRequirements.trim()}`);
    }
    if (archSecurityItems.length > 0) {
      secParts.push(`Security Controls:\n${buildBulletList(archSecurityItems)}`);
    }
    if (securityNfrs.length > 0) {
      secParts.push(
        `Security Quality Requirements:\n${buildBulletList(
          securityNfrs.map((n) => `${n.id} (${n.metric || 'Baseline'}): ${n.description}`)
        )}`
      );
    }
    rawSections.push({
      title: 'Security Requirements',
      content: secParts.join('\n\n'),
      tables: [],
      origin: arch ? 'ai-suggested' : 'confirmed',
    });
  } else if (includeMissingNotes) {
    rawSections.push({
      title: 'Security Requirements',
      content:
        '[Assumption] No explicit security requirements were provided. Baseline expectations typically include authenticated access control, encrypted transport (TLS/HTTPS), server-side input validation, and protection of credentials and sensitive user records. Confirm applicable compliance obligations with stakeholders.',
      tables: [],
      origin: 'assumption',
      isEmptyNote: true,
    });
  }

  // Constraints and Assumptions
  const assumptionItems = [
    ...project.assumptions,
    project.scope.limitations.trim() ? `Limitation: ${project.scope.limitations.trim()}` : '',
  ].filter(Boolean);
  if (assumptionItems.length > 0) {
    rawSections.push({
      title: 'Constraints and Assumptions',
      content: buildBulletList(assumptionItems),
      tables: [],
      origin: 'assumption',
    });
  }

  // Acceptance Criteria
  const criteriaList = project.functionalRequirements
    .filter((f) => f.expectedResult.trim().length > 0)
    .map((f) => `${f.id} (${f.title}): ${f.expectedResult.trim()}`);
  if (criteriaList.length > 0) {
    rawSections.push({
      title: 'Acceptance Criteria',
      content: `The release will be accepted once all high-priority requirements pass verification:\n\n${buildBulletList(criteriaList)}`,
      tables: [],
      origin: 'confirmed',
    });
  }

  // Future Enhancements
  if (project.futureEnhancements.filter((e) => e.trim()).length > 0) {
    rawSections.push({
      title: 'Future Enhancements',
      content: buildBulletList(project.futureEnhancements),
      tables: [],
      origin: 'confirmed',
    });
  }

  // Conclusion
  rawSections.push({
    title: 'Conclusion',
    content: `This Software Requirement Specification establishes the functional, non-functional, and technical baseline for ${project.name} (Version ${project.version || '1.0'}). Any subsequent scope additions or changes to high-priority requirements should be reviewed through formal change control and reflected in an updated document revision.${
      validation.missingAreas.length > 0
        ? `\n\nOpen Items Before Final Sign-Off:\n${buildBulletList(validation.missingAreas.map((area) => `Review and complete: ${area}`))}`
        : ''
    }`,
    tables: [],
    origin: 'confirmed',
  });

  // Assign numbers cleanly and optionally insert TOC section at index 0
  const sections: SRSSection[] = rawSections.map((sec, idx) => ({
    id: makeId('sec'),
    number: String(idx + 1),
    title: sec.title,
    content: sec.content,
    tables: sec.tables,
    origin: sec.origin,
    isEmptyNote: sec.isEmptyNote,
  }));

  if (includeToc) {
    const tocContent = sections.map((s) => `${s.number}. ${s.title}`).join('\n');
    sections.unshift({
      id: makeId('sec'),
      number: '0',
      title: 'Table of Contents',
      content: tocContent,
      tables: [],
      origin: 'confirmed',
    });
  }

  return {
    id: options?.existingDocumentId || makeId('doc'),
    projectId: project.id,
    projectName: project.name || 'Untitled Project',
    title: `${project.name || 'Untitled Project'} — Software Requirement Specification`,
    version: project.version || '1.0',
    author: project.owner || 'Project Owner',
    status: validation.score >= 80 ? 'Completed' : validation.score >= 45 ? 'In Progress' : 'Draft',
    createdAt: now,
    updatedAt: now,
    sections,
    completenessScore: validation.score,
    warnings: validation.issues.filter((i) => i.severity !== 'info').map((i) => i.message),
  };
}
