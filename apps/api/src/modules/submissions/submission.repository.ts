import type { ProjectDefinition, SubmissionRecord } from '@focusly/shared';
import crypto from 'node:crypto';

export interface SubmissionRepository {
  listProjects(): Promise<ProjectDefinition[]>;
  findProjectById(id: string): Promise<ProjectDefinition | null>;
  save(submission: Omit<SubmissionRecord, 'id'>): Promise<SubmissionRecord>;
  findById(id: string): Promise<SubmissionRecord | null>;
  listByUser(userId: string): Promise<SubmissionRecord[]>;
  update(submission: SubmissionRecord): Promise<SubmissionRecord>;
}

const SEED_PROJECTS: ProjectDefinition[] = [
  {
    id: 'proj-zod-api',
    courseId: 'course-ts-fullstack',
    conceptId: 'concept-zod-validation',
    conceptName: 'Runtime Schema Validation',
    title: 'Design a Zod-Validated API Endpoint',
    mode: 'coding_task',
    description:
      'Write a Zod schema and Express middleware pattern that validates email and returns 400 on failure.',
    maxScore: 6,
    rubricCriteria: [
      {
        id: 'crit-z-object',
        label: 'Defines a Zod object schema (z.object / z.string)',
        keywords: ['z.object', 'z.string'],
        maxPoints: 2,
      },
      {
        id: 'crit-safeparse',
        label: 'Uses safeParse or validation middleware',
        keywords: ['safeparse', 'validate'],
        maxPoints: 2,
      },
      {
        id: 'crit-400',
        label: 'Returns 400 Bad Request on invalid input',
        keywords: ['400', 'error'],
        maxPoints: 2,
      },
    ],
  },
  {
    id: 'proj-auth-scenario',
    courseId: 'course-ts-fullstack',
    conceptId: 'concept-rest-auth',
    conceptName: 'Stateless JWT & RBAC',
    title: 'Practical Security Scenario: Token Storage & Ownership',
    mode: 'practical_project',
    description:
      'Describe how your API protects refresh tokens and prevents learners from reading another learner’s data.',
    maxScore: 4,
    rubricCriteria: [
      {
        id: 'crit-cookie',
        label: 'Uses HttpOnly + SameSite cookies and token rotation',
        keywords: ['httponly', 'rotat'],
        maxPoints: 2,
      },
      {
        id: 'crit-owner',
        label: 'Enforces resource ownership and RBAC checks (403)',
        keywords: ['ownership', '403', 'rbac'],
        maxPoints: 2,
      },
    ],
  },
  {
    id: 'proj-nursing-triage',
    courseId: 'course-nursing-triage',
    conceptId: 'concept-vitals',
    conceptName: 'Vital Signs Baseline',
    title: 'Clinical Scenario: Initial Patient Intake Checklist',
    mode: 'spaced_practice',
    description:
      'Outline the core vital signs and hand hygiene steps during a patient intake assessment.',
    maxScore: 4,
    rubricCriteria: [
      {
        id: 'crit-vitals',
        label: 'Lists blood pressure, heart rate, temperature, and respiration',
        keywords: ['blood pressure', 'temperature', 'respir'],
        maxPoints: 2,
      },
      {
        id: 'crit-hygiene',
        label: 'Includes hand hygiene before patient contact',
        keywords: ['hand', 'before'],
        maxPoints: 2,
      },
    ],
  },
];

export class InMemorySubmissionRepository implements SubmissionRepository {
  private readonly projects: ProjectDefinition[] = [...SEED_PROJECTS];
  private readonly submissions: SubmissionRecord[] = [];

  async listProjects(): Promise<ProjectDefinition[]> {
    return [...this.projects];
  }

  async findProjectById(id: string): Promise<ProjectDefinition | null> {
    return this.projects.find((p) => p.id === id) ?? null;
  }

  async save(submission: Omit<SubmissionRecord, 'id'>): Promise<SubmissionRecord> {
    const record: SubmissionRecord = {
      ...submission,
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
    };
    this.submissions.unshift(record);
    return record;
  }

  async findById(id: string): Promise<SubmissionRecord | null> {
    return this.submissions.find((s) => s.id === id) ?? null;
  }

  async listByUser(userId: string): Promise<SubmissionRecord[]> {
    return this.submissions.filter((s) => s.userId === userId);
  }

  async update(submission: SubmissionRecord): Promise<SubmissionRecord> {
    const idx = this.submissions.findIndex((s) => s.id === submission.id);
    if (idx !== -1) {
      this.submissions[idx] = submission;
    }
    return submission;
  }
}
