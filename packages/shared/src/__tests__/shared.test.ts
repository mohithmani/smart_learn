import { describe, expect, it } from 'vitest';
import {
  API_PREFIX,
  USER_ROLES,
  courseInputSchema,
  generateRoadmapSchema,
  healthResponseSchema,
  learnerProfileInputSchema,
  presignUploadSchema,
  reassessmentRequestSchema,
  createSubmissionSchema,
  createMeetingSchema,
  createOpportunitySchema,
  registerSchema,
  resourceSourceSchema,
  startDiagnosticSchema,
  structuredAiOutputSchema,
  tutorMessageInputSchema,
  whiteboardSceneSchema,
  analyzeVideoQuestionSchema,
} from '../index.js';

describe('@focusly/shared contracts', () => {
  it('exposes the expected API prefix and roles', () => {
    expect(API_PREFIX).toBe('/api/v1');
    expect(USER_ROLES).toEqual(['learner', 'instructor', 'mentor', 'moderator', 'admin']);
  });

  it('validates a conformant health response', () => {
    const parsed = healthResponseSchema.parse({
      status: 'ok',
      service: 'focusly-api',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
    });
    expect(parsed.status).toBe('ok');
  });

  it('normalizes email and accepts any non-empty password in registerSchema', () => {
    const parsed = registerSchema.parse({
      email: '  Learner@Example.COM ',
      password: 'abc',
      displayName: 'Amina',
    });
    expect(parsed.email).toBe('learner@example.com');
    expect(parsed.locale).toBe('en');

    expect(() =>
      registerSchema.parse({
        email: 'bad@example.com',
        password: '',
        displayName: 'Amina',
      }),
    ).toThrow();
  });

  it('allows standaloneMode without streamId and requires streamId otherwise', () => {
    const standalone = learnerProfileInputSchema.parse({
      standaloneMode: true,
      careerPurpose: 'Learn TypeScript',
    });
    expect(standalone.standaloneMode).toBe(true);

    expect(() =>
      learnerProfileInputSchema.parse({
        standaloneMode: false,
        streamId: null,
      }),
    ).toThrow();
  });

  it('validates courseInputSchema with regional and curriculum metadata', () => {
    const parsed = courseInputSchema.parse({
      title: 'TypeScript Foundations',
      slug: 'typescript-foundations',
      summary: 'Learn strict TypeScript types, generics, and Zod validation.',
      isStandalone: true,
      skills: ['TypeScript', 'Zod'],
      publishingState: 'published',
      region: 'Global',
      currency: 'USD',
    });
    expect(parsed.publishingState).toBe('published');
    expect(parsed.skills).toEqual(['TypeScript', 'Zod']);
  });

  it('validates startDiagnosticSchema and reassessmentRequestSchema', () => {
    expect(startDiagnosticSchema.parse({ courseId: 'course-ts-fullstack' }).courseId).toBe(
      'course-ts-fullstack',
    );
    expect(
      reassessmentRequestSchema.parse({ reason: 'My rubric response covered HttpOnly cookies.' })
        .reason,
    ).toContain('HttpOnly');
    expect(
      generateRoadmapSchema.parse({
        courseId: 'course-ts-fullstack',
        goal: 'Master TypeScript APIs',
        weeklyHours: 8,
      }).weeklyHours,
    ).toBe(8);
  });

  it('validates tutorMessageInputSchema and structuredAiOutputSchema', () => {
    const req = tutorMessageInputSchema.parse({
      task: 'tutor',
      question: 'What is a Zod schema?',
      consentToAiProcessing: true,
    });
    expect(req.task).toBe('tutor');

    const out = structuredAiOutputSchema.parse({
      answer: 'Zod validates runtime payloads against TypeScript-inferred schemas.',
      confidence: 'high',
    });
    expect(out.confidence).toBe('high');

    const res = resourceSourceSchema.parse({
      title: 'TypeScript Handbook',
      url: 'https://www.typescriptlang.org/docs/handbook/',
      publisher: 'Microsoft TypeScript',
      excerpt: 'Strict mode enables a wide range of type checking behavior.',
    });
    expect(res.approved).toBe(true);

    const scene = whiteboardSceneSchema.parse({
      title: 'Request Flow',
      elements: [
        { id: 'r1', kind: 'rect', x: 20, y: 20, width: 140, height: 60, label: 'Client' },
        { id: 'a1', kind: 'arrow', x1: 160, y1: 50, x2: 240, y2: 50 },
        { id: 'eq1', kind: 'equation', x: 20, y: 120, expression: 'f(x) = Zod.parse(x)' },
      ],
    });
    expect(scene.elements).toHaveLength(3);

    const vq = analyzeVideoQuestionSchema.parse({
      timestampSeconds: 125,
      question: 'Why did the speaker use z.infer here?',
    });
    expect(vq.timestampSeconds).toBe(125);

    const up = presignUploadSchema.parse({
      fileName: 'notes.png',
      mimeType: 'image/png',
      sizeBytes: 1024,
    });
    expect(up.purpose).toBe('study_image');

    expect(() =>
      presignUploadSchema.parse({
        fileName: 'malware.exe',
        mimeType: 'application/x-msdownload',
        sizeBytes: 1024,
      }),
    ).toThrow();

    const sub = createSubmissionSchema.parse({
      projectId: 'proj-zod-api',
      mode: 'coding_task',
      content: 'export const userSchema = z.object({ email: z.string().email() });',
    });
    expect(sub.mode).toBe('coding_task');

    const mtg = createMeetingSchema.parse({
      title: 'Weekly TypeScript Office Hours',
      provider: 'livekit',
      scheduledAt: '2026-12-20T15:00:00.000Z',
    });
    expect(mtg.waitingRoomEnabled).toBe(true);

    const opp = createOpportunitySchema.parse({
      title: 'Global Youth AI Hackathon',
      kind: 'hackathon',
      provider: 'Open Youth Tech',
      officialUrl: 'https://example.org/hackathon',
      eligibility: 'Ages 16-24 worldwide',
      expiresAt: '2027-02-01T00:00:00.000Z',
    });
    expect(opp.kind).toBe('hackathon');
  });
});
