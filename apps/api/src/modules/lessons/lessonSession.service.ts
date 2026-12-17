import type { LessonSession, WhiteboardScene } from '@focusly/shared';
import crypto from 'node:crypto';
import { HttpError } from '../auth/auth.service.js';
import type { LessonSessionRepository } from './lessonSession.repository.js';

function buildDefaultScene(lessonTitle: string): WhiteboardScene {
  return {
    title: `${lessonTitle} — Architecture Diagram`,
    width: 720,
    height: 300,
    elements: [
      {
        id: 'node-client',
        kind: 'rect',
        x: 30,
        y: 90,
        width: 150,
        height: 64,
        label: 'Learner Input',
        fill: '#eff6ff',
        stroke: '#1d4ed8',
      },
      {
        id: 'arrow-1',
        kind: 'arrow',
        x1: 180,
        y1: 122,
        x2: 265,
        y2: 122,
        label: 'Zod',
        stroke: '#334155',
      },
      {
        id: 'node-service',
        kind: 'rect',
        x: 265,
        y: 90,
        width: 170,
        height: 64,
        label: 'Validated Service',
        fill: '#f0fdfa',
        stroke: '#0f766e',
      },
      {
        id: 'arrow-2',
        kind: 'arrow',
        x1: 435,
        y1: 122,
        x2: 520,
        y2: 122,
        label: 'Persist',
        stroke: '#334155',
      },
      {
        id: 'node-db',
        kind: 'circle',
        cx: 580,
        cy: 122,
        r: 44,
        label: 'MongoDB',
        fill: '#f8fafc',
        stroke: '#334155',
      },
      {
        id: 'eq-1',
        kind: 'equation',
        x: 30,
        y: 230,
        expression: 'SafePayload = Schema.parse(UntrustedInput)',
      },
    ],
  };
}

export class LessonSessionService {
  constructor(private readonly repo: LessonSessionRepository) {}

  async startOrResume(
    userId: string,
    lessonId: string,
    courseId: string,
    concepts?: string[],
  ): Promise<LessonSession> {
    const existing = await this.repo.findByUserAndLesson(userId, lessonId);
    if (existing) return existing;

    const now = new Date().toISOString();
    const isJavaOop = lessonId === 'les-java-oop';
    const title = isJavaOop
      ? 'Java Object-Oriented Programming (OOP)'
      : lessonId === 'les-ts-1'
        ? 'Designing Shared Contracts with Zod'
        : `Lesson Workspace (${lessonId})`;

    const resolvedConcepts =
      concepts && concepts.length > 0
        ? concepts
        : isJavaOop
          ? ['Classes and Objects', 'Constructors', 'Inheritance', 'Polymorphism', 'Abstraction']
          : ['Runtime Validation', 'Zod Schemas', 'Shared TypeScript Contracts'];

    return this.repo.create({
      userId,
      lessonId,
      courseId,
      title,
      concepts: resolvedConcepts,
      objectives: isJavaOop
        ? [
            'Model domain entities with Java Classes, Objects, and Constructors.',
            'Reuse and specialize behavior using Inheritance and Polymorphism.',
            'Design clean contracts with Abstraction (abstract classes and interfaces).',
          ]
        : [
            'Understand why TypeScript compile-time types need runtime schema validation.',
            'Model request payloads cleanly in a shared workspace package.',
            'Inspect structured architecture diagrams without executing untrusted code.',
          ],
      explanation: isJavaOop
        ? 'Java OOP organizes software around Classes (blueprints) and Objects (instances). Constructors initialize object state, Inheritance shares behavior from parent classes, Polymorphism enables method overriding and dynamic dispatch, and Abstraction hides implementation details behind interfaces or abstract classes.'
        : 'TypeScript interfaces are erased when compiled to JavaScript. At API boundaries, Zod validates untrusted JSON payloads at runtime and infers static TypeScript types from the same single source of truth.',
      examples: isJavaOop
        ? [
            {
              title: 'Java Class, Constructor & Polymorphism',
              snippet:
                'abstract class Shape { abstract double area(); }\nclass Circle extends Shape { private final double r; Circle(double r) { this.r = r; } double area() { return Math.PI * r * r; } }',
            },
          ]
        : [
            {
              title: 'Shared Contract Pattern',
              snippet: 'export const itemSchema = z.object({ title: z.string().min(3) });',
            },
          ],
      checkpoints: isJavaOop
        ? [
            {
              id: 'cp-1',
              prompt: 'Explain the difference between a Class, an Object, and a Constructor.',
              completed: false,
            },
            {
              id: 'cp-2',
              prompt: 'Describe how Polymorphism and Abstraction work together in Java.',
              completed: false,
            },
          ]
        : [
            {
              id: 'cp-1',
              prompt: 'Explain in your own words why Zod complements TypeScript.',
              completed: false,
            },
            {
              id: 'cp-2',
              prompt: 'Save an annotated whiteboard snapshot of the validation flow.',
              completed: false,
            },
          ],
      recap: isJavaOop
        ? 'Combine encapsulation with Constructors, code reuse via Inheritance, flexible behavior via Polymorphism, and clean boundaries via Abstraction.'
        : 'Validate at every API boundary with Zod, share schemas across web and API, and keep controllers thin.',
      whiteboard: buildDefaultScene(title),
      snapshots: [],
      annotations: [],
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
  }

  async getSession(userId: string, sessionId: string): Promise<LessonSession> {
    const session = await this.repo.findById(sessionId);
    if (!session) throw new HttpError(404, 'Lesson session not found');
    if (session.userId !== userId) throw new HttpError(403, 'Forbidden: ownership required');
    return session;
  }

  async updateProgress(
    userId: string,
    sessionId: string,
    input: { note?: string; checkpointId?: string },
  ): Promise<LessonSession> {
    const session = await this.getSession(userId, sessionId);
    const nextAnnotations = input.note
      ? [
          ...session.annotations,
          {
            id: crypto.randomUUID().slice(0, 8),
            note: input.note,
            createdAt: new Date().toISOString(),
          },
        ]
      : session.annotations;

    const nextCheckpoints = input.checkpointId
      ? session.checkpoints.map((cp) =>
          cp.id === input.checkpointId ? { ...cp, completed: true } : cp,
        )
      : session.checkpoints;

    const allDone = nextCheckpoints.length > 0 && nextCheckpoints.every((cp) => cp.completed);

    return this.repo.update({
      ...session,
      annotations: nextAnnotations,
      checkpoints: nextCheckpoints,
      status: allDone ? 'completed' : 'active',
      updatedAt: new Date().toISOString(),
    });
  }

  async saveWhiteboard(
    userId: string,
    sessionId: string,
    scene: WhiteboardScene,
    snapshotLabel?: string,
  ): Promise<LessonSession> {
    const session = await this.getSession(userId, sessionId);
    const nextSnapshots = snapshotLabel
      ? [
          {
            id: crypto.randomUUID().slice(0, 8),
            label: snapshotLabel,
            scene,
            savedAt: new Date().toISOString(),
          },
          ...session.snapshots,
        ].slice(0, 15)
      : session.snapshots;

    return this.repo.update({
      ...session,
      whiteboard: scene,
      snapshots: nextSnapshots,
      updatedAt: new Date().toISOString(),
    });
  }

  async completeSession(userId: string, sessionId: string): Promise<LessonSession> {
    const session = await this.getSession(userId, sessionId);
    return this.repo.update({
      ...session,
      status: 'completed',
      updatedAt: new Date().toISOString(),
    });
  }
}
