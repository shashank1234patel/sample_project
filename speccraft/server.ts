import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length < 10) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function parseJsonSafe<T>(raw: string | undefined, fallbackError: string): T {
  const text = (raw || '').trim();
  if (!text) {
    throw new Error(fallbackError);
  }
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const client = getGeminiClient();
    res.json({
      configured: client !== null,
      provider: client ? 'gemini-helium' : 'offline-template-only',
    });
  });

  app.post('/api/ai/analyze-idea', async (req: Request, res: Response) => {
    const idea = clampString(req.body?.idea, 4000);
    if (idea.length < 10) {
      res.status(400).json({ error: 'Please enter a project idea of at least 10 characters.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or switch to Offline Template Mode.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are SpecCraft AI, a senior software requirements architect specializing in IEEE-830 SRS documents. Analyze the user software idea accurately without inventing fictional facts; clearly label any assumptions inside the assumptions array. Keep all wording concrete, testable, and professional.',
        input: `Analyze this software project idea and produce structured SRS foundation elements:\n\n${idea}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              projectName: { type: 'string' },
              summary: { type: 'string' },
              objectives: { type: 'array', items: { type: 'string' } },
              scopeIncluded: { type: 'array', items: { type: 'string' } },
              scopeExcluded: { type: 'array', items: { type: 'string' } },
              userRoles: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    description: { type: 'string' },
                  },
                  required: ['name', 'description'],
                },
              },
              functionalRequirements: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    description: { type: 'string' },
                    priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                    userRole: { type: 'string' },
                    expectedResult: { type: 'string' },
                  },
                  required: ['title', 'description', 'priority', 'userRole', 'expectedResult'],
                },
              },
              nonFunctionalRequirements: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: { type: 'string' },
                    description: { type: 'string' },
                    metric: { type: 'string' },
                  },
                  required: ['category', 'description', 'metric'],
                },
              },
              followUpQuestions: { type: 'array', items: { type: 'string' } },
              assumptions: { type: 'array', items: { type: 'string' } },
            },
            required: [
              'projectName',
              'summary',
              'objectives',
              'scopeIncluded',
              'scopeExcluded',
              'userRoles',
              'functionalRequirements',
              'nonFunctionalRequirements',
              'followUpQuestions',
              'assumptions',
            ],
          },
        },
      });

      const data = parseJsonSafe<Record<string, unknown>>(
        interaction.output_text,
        'Empty response received from Gemini AI.'
      );
      res.json({ result: data, source: 'gemini-helium' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to analyze project idea.';
      console.error('AI analyze-idea error:', message);
      res.status(502).json({ error: `Gemini AI request failed: ${message}` });
    }
  });

  app.post('/api/ai/analyze-project-full', async (req: Request, res: Response) => {
    const projectName = clampString(req.body?.projectName, 160);
    const description = clampString(req.body?.description, 4000);
    const mainPurpose = clampString(req.body?.mainPurpose, 1000);
    const additionalInfo = clampString(req.body?.additionalInfo, 2000);
    const otherUser = clampString(req.body?.otherUser, 200);
    const targetUsers = Array.isArray(req.body?.targetUsers)
      ? req.body.targetUsers
          .slice(0, 12)
          .map((u: unknown) => clampString(u, 80))
          .filter(Boolean)
      : [];

    if (description.length < 10) {
      res.status(400).json({ error: 'Please describe your project idea in at least 10 characters.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or switch to Demo Mode.',
      });
      return;
    }

    const audienceText = [
      ...targetUsers.filter((u: string) => u !== 'Other'),
      otherUser,
    ]
      .filter(Boolean)
      .join(', ');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: [
          'You are SpecCraft AI acting as a Senior Software Architect, Business Analyst, System Designer, Technical Consultant, and Software Requirement Engineer.',
          'Your user may be a beginner or student who only has a project idea. Do NOT expect them to know technical choices.',
          'Analyze their idea deeply and make smart, PROJECT-SPECIFIC technology recommendations tailored to the real scale and domain. Do NOT recommend the exact same stack for every project and do NOT overengineer small projects (for example, suggest simple SQLite/Supabase/static hosting for tiny prototypes, PostgreSQL for relational transactional apps like food delivery/banking/college portals, MongoDB/Firestore for flexible real-time catalogs, Python/FastAPI for ML/data apps, React Native/Flutter for mobile-first apps).',
          'For every recommendation, explain in simple English: purpose, why you selected it for this project, whether it is Essential or Optional, and a simpler alternative. Never claim a technology is mandatory when it is only one valid option.',
          'Write testable functional requirements using "The system shall..." phrasing and measurable non-functional targets.',
          'Clearly place assumptions inside the assumptions array instead of inventing confirmed business rules. Report any conflicting requirements inside conflictsDetected and only ask 2-4 simple non-technical follow-up questions in followUpQuestions.',
        ].join(' '),
        input: [
          `Project Name: ${projectName || 'Infer a suitable name from the idea'}`,
          `Project Description: ${description}`,
          audienceText ? `Target Users: ${audienceText}` : 'Target Users: Infer from the description',
          mainPurpose ? `Main Purpose: ${mainPurpose}` : '',
          additionalInfo ? `Additional Information: ${additionalInfo}` : '',
        ]
          .filter(Boolean)
          .join('\n\n'),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              projectName: { type: 'string' },
              projectType: { type: 'string' },
              category: { type: 'string' },
              overview: { type: 'string' },
              purpose: { type: 'string' },
              problemsSolved: { type: 'string' },
              expectedOutcomes: { type: 'string' },
              objectives: { type: 'array', items: { type: 'string' } },
              scopeIncluded: { type: 'array', items: { type: 'string' } },
              scopeExcluded: { type: 'array', items: { type: 'string' } },
              targetAudience: { type: 'string' },
              userRoles: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    responsibilities: { type: 'string' },
                    permissions: { type: 'string' },
                  },
                  required: ['name', 'responsibilities', 'permissions'],
                },
              },
              mainFeatures: { type: 'array', items: { type: 'string' } },
              functionalRequirements: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    description: { type: 'string' },
                    priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                    userRole: { type: 'string' },
                    expectedResult: { type: 'string' },
                  },
                  required: ['title', 'description', 'priority', 'userRole', 'expectedResult'],
                },
              },
              nonFunctionalRequirements: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: { type: 'string' },
                    description: { type: 'string' },
                    metric: { type: 'string' },
                  },
                  required: ['category', 'description', 'metric'],
                },
              },
              recommendations: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    layer: { type: 'string' },
                    technology: { type: 'string' },
                    purpose: { type: 'string' },
                    whySelected: { type: 'string' },
                    essential: { type: 'string', enum: ['Essential', 'Optional'] },
                    simplerAlternative: { type: 'string' },
                  },
                  required: ['layer', 'technology', 'purpose', 'whySelected', 'essential', 'simplerAlternative'],
                },
              },
              frontendArchitecture: { type: 'string' },
              backendArchitecture: { type: 'string' },
              databaseNotes: { type: 'string' },
              apiIntegrationsNotes: { type: 'string' },
              authenticationRequirements: { type: 'string' },
              securityRequirements: { type: 'array', items: { type: 'string' } },
              systemArchitecture: { type: 'string' },
              hardwareRequirements: { type: 'string' },
              softwareRequirements: { type: 'string' },
              networkRequirements: { type: 'string' },
              browserSupport: { type: 'string' },
              operatingSystems: { type: 'string' },
              deploymentSummary: { type: 'string' },
              futureEnhancements: { type: 'array', items: { type: 'string' } },
              assumptions: { type: 'array', items: { type: 'string' } },
              conflictsDetected: { type: 'array', items: { type: 'string' } },
              followUpQuestions: { type: 'array', items: { type: 'string' } },
            },
            required: [
              'projectName',
              'projectType',
              'category',
              'overview',
              'purpose',
              'objectives',
              'scopeIncluded',
              'scopeExcluded',
              'targetAudience',
              'userRoles',
              'mainFeatures',
              'functionalRequirements',
              'nonFunctionalRequirements',
              'recommendations',
              'frontendArchitecture',
              'backendArchitecture',
              'databaseNotes',
              'apiIntegrationsNotes',
              'authenticationRequirements',
              'securityRequirements',
              'systemArchitecture',
              'hardwareRequirements',
              'softwareRequirements',
              'deploymentSummary',
              'futureEnhancements',
              'assumptions',
              'conflictsDetected',
              'followUpQuestions',
            ],
          },
        },
      });

      const data = parseJsonSafe<Record<string, unknown>>(
        interaction.output_text,
        'Empty response received from Gemini AI.'
      );
      res.json({ result: data, source: 'gemini-helium' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to analyze project.';
      console.error('AI analyze-project-full error:', message);
      res.status(502).json({ error: `Gemini AI request failed: ${message}` });
    }
  });

  app.post('/api/ai/generate-requirements', async (req: Request, res: Response) => {
    const projectName = clampString(req.body?.projectName, 200);
    const description = clampString(req.body?.description, 3000);
    const focus = clampString(req.body?.focus, 1000);
    const existingTitles = Array.isArray(req.body?.existingTitles)
      ? req.body.existingTitles.slice(0, 40).map((t: unknown) => clampString(t, 120)).filter(Boolean)
      : [];

    if (!projectName && !description) {
      res.status(400).json({ error: 'Project name or description is required.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or switch to Offline Template Mode.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are SpecCraft AI. Generate concise, testable, non-duplicate software requirements tailored to the given project context. Avoid duplicating existing requirement titles. Mark assumptions clearly in followUpNotes.',
        input: [
          `Project: ${projectName || 'Untitled Project'}`,
          `Description: ${description}`,
          `Focus area: ${focus || 'Core functional and quality requirements'}`,
          existingTitles.length > 0 ? `Already defined requirements (do not duplicate): ${existingTitles.join('; ')}` : '',
          'Return 4 to 6 functional requirements and 3 to 4 non-functional requirements.',
        ]
          .filter(Boolean)
          .join('\n\n'),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              functionalRequirements: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    description: { type: 'string' },
                    priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                    userRole: { type: 'string' },
                    expectedResult: { type: 'string' },
                  },
                  required: ['title', 'description', 'priority', 'userRole', 'expectedResult'],
                },
              },
              nonFunctionalRequirements: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: { type: 'string' },
                    description: { type: 'string' },
                    metric: { type: 'string' },
                  },
                  required: ['category', 'description', 'metric'],
                },
              },
              followUpNotes: { type: 'array', items: { type: 'string' } },
            },
            required: ['functionalRequirements', 'nonFunctionalRequirements', 'followUpNotes'],
          },
        },
      });

      const data = parseJsonSafe<Record<string, unknown>>(
        interaction.output_text,
        'Empty response received from Gemini AI.'
      );
      res.json({ result: data, source: 'gemini-helium' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate requirements.';
      console.error('AI generate-requirements error:', message);
      res.status(502).json({ error: `Gemini AI request failed: ${message}` });
    }
  });

  app.post('/api/ai/improve-requirement', async (req: Request, res: Response) => {
    const title = clampString(req.body?.title, 200);
    const description = clampString(req.body?.description, 2000);
    const role = clampString(req.body?.userRole, 120);

    if (description.length < 6) {
      res.status(400).json({ error: 'Please provide a requirement description to analyze.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or switch to Offline Template Mode.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are SpecCraft AI, a requirements quality reviewer. Identify ambiguous phrasing (such as fast, easy, secure, user-friendly, etc.), missing measurable acceptance criteria, and rewrite the requirement cleanly using "The system shall..." phrasing. Do not invent unsupported domain rules; flag missing details as questions.',
        input: `Title: ${title || 'Untitled'}\nRole: ${role || 'Unspecified'}\nDraft Requirement: ${description}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              improvedTitle: { type: 'string' },
              improvedDescription: { type: 'string' },
              suggestedPriority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
              expectedResult: { type: 'string' },
              ambiguitiesFound: { type: 'array', items: { type: 'string' } },
              missingInformation: { type: 'array', items: { type: 'string' } },
              qualitySummary: { type: 'string' },
            },
            required: [
              'improvedTitle',
              'improvedDescription',
              'suggestedPriority',
              'expectedResult',
              'ambiguitiesFound',
              'missingInformation',
              'qualitySummary',
            ],
          },
        },
      });

      const data = parseJsonSafe<Record<string, unknown>>(
        interaction.output_text,
        'Empty response received from Gemini AI.'
      );
      res.json({ result: data, source: 'gemini-helium' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to improve requirement.';
      console.error('AI improve-requirement error:', message);
      res.status(502).json({ error: `Gemini AI request failed: ${message}` });
    }
  });

  app.post('/api/ai/review-project', async (req: Request, res: Response) => {
    const projectSummary = clampString(JSON.stringify(req.body?.project || {}), 18000);
    if (projectSummary.length < 10) {
      res.status(400).json({ error: 'Project data is required for review.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or switch to Offline Template Mode.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are SpecCraft AI reviewing a software project specification prior to SRS generation. Evaluate completeness honestly from 0 to 100 based strictly on what is present in the JSON. List specific missing sections, potential conflicts, actionable improvements, and clarifying follow-up questions.',
        input: `Review this project JSON:\n${projectSummary}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              completenessScore: { type: 'integer' },
              summary: { type: 'string' },
              missingRequirements: { type: 'array', items: { type: 'string' } },
              potentialConflicts: { type: 'array', items: { type: 'string' } },
              suggestions: { type: 'array', items: { type: 'string' } },
              followUpQuestions: { type: 'array', items: { type: 'string' } },
            },
            required: [
              'completenessScore',
              'summary',
              'missingRequirements',
              'potentialConflicts',
              'suggestions',
              'followUpQuestions',
            ],
          },
        },
      });

      const data = parseJsonSafe<Record<string, unknown>>(
        interaction.output_text,
        'Empty response received from Gemini AI.'
      );
      res.json({ result: data, source: 'gemini-helium' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to review project.';
      console.error('AI review-project error:', message);
      res.status(502).json({ error: `Gemini AI request failed: ${message}` });
    }
  });

  app.post('/api/ai/regenerate-section', async (req: Request, res: Response) => {
    const sectionTitle = clampString(req.body?.sectionTitle, 200);
    const currentContent = clampString(req.body?.currentContent, 6000);
    const instruction = clampString(req.body?.instruction, 1000);
    const projectContext = clampString(req.body?.projectContext, 4000);

    if (!sectionTitle) {
      res.status(400).json({ error: 'Section title is required.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or switch to Offline Template Mode.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are SpecCraft AI editing a single section of a formal Software Requirement Specification (SRS). Write clear, concise, IEEE-830 aligned prose without markdown code fences. Do not invent factual commitments not present in the project context; prefix any assumption explicitly with "[Assumption]".',
        input: [
          `Section: ${sectionTitle}`,
          `Project context: ${projectContext}`,
          currentContent ? `Current section text:\n${currentContent}` : '',
          `Requested edit: ${instruction || 'Refine clarity, completeness, and professional SRS phrasing.'}`,
        ]
          .filter(Boolean)
          .join('\n\n'),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              content: { type: 'string' },
              notes: { type: 'array', items: { type: 'string' } },
            },
            required: ['content', 'notes'],
          },
        },
      });

      const data = parseJsonSafe<{ content: string; notes: string[] }>(
        interaction.output_text,
        'Empty response received from Gemini AI.'
      );
      res.json({ result: data, source: 'gemini-helium' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to regenerate section.';
      console.error('AI regenerate-section error:', message);
      res.status(502).json({ error: `Gemini AI request failed: ${message}` });
    }
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const message = clampString(req.body?.message, 3000);
    const projectContext = clampString(req.body?.projectContext, 4000);
    const history = Array.isArray(req.body?.history)
      ? req.body.history
          .slice(-8)
          .map((item: { role?: unknown; content?: unknown }) => ({
            role: item?.role === 'assistant' ? 'assistant' : 'user',
            content: clampString(item?.content, 1500),
          }))
          .filter((item: { content: string }) => item.content.length > 0)
      : [];

    if (!message) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or switch to Offline Template Mode.',
      });
      return;
    }

    try {
      const conversationTranscript = history
        .map((m: { role: string; content: string }) => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.content}`)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are SpecCraft AI, a practical software requirements engineer helping users write clearer SRS documents. Answer concisely with structured bullet points when useful. Label assumptions explicitly. Ask one focused follow-up question when essential details are missing. Avoid fluff.',
        input: [
          projectContext ? `Active project context:\n${projectContext}` : '',
          conversationTranscript ? `Recent conversation:\n${conversationTranscript}` : '',
          `User: ${message}`,
        ]
          .filter(Boolean)
          .join('\n\n'),
      });

      const reply = (interaction.output_text || '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Gemini AI returned an empty response.' });
        return;
      }

      res.json({ reply, source: 'gemini-helium' });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Chat request failed.';
      console.error('AI chat error:', errMsg);
      res.status(502).json({ error: `Gemini AI request failed: ${errMsg}` });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found' });
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SpecCraft server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
