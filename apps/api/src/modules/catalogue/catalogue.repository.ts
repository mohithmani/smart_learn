import type {
  CareerPathInput,
  CareerPathSummary,
  CourseEnrolment,
  CourseInput,
  CourseRecord,
  CourseUpdateInput,
  SpecializationInput,
  SpecializationSummary,
  StreamInput,
  StreamSummary,
} from '@focusly/shared';
import crypto from 'node:crypto';
import {
  INITIAL_CAREER_PATHS,
  INITIAL_SPECIALIZATIONS,
  INITIAL_STREAMS,
} from './initialStreams.seed.js';

export interface CourseFilter {
  q?: string;
  streamId?: string;
  standalone?: boolean;
  difficulty?: string;
  includeUnpublished?: boolean;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface CatalogueRepository {
  listStreams(): Promise<StreamSummary[]>;
  createStream(input: StreamInput): Promise<StreamSummary>;
  listSpecializations(streamId: string): Promise<SpecializationSummary[]>;
  createSpecialization(input: SpecializationInput): Promise<SpecializationSummary>;
  listCareers(specializationId: string): Promise<CareerPathSummary[]>;
  createCareer(input: CareerPathInput): Promise<CareerPathSummary>;
  listCourses(filter: CourseFilter): Promise<CourseRecord[]>;
  findCourseById(id: string): Promise<CourseRecord | null>;
  createCourse(input: CourseInput): Promise<CourseRecord>;
  updateCourse(id: string, patch: CourseUpdateInput): Promise<CourseRecord | null>;
  enrol(userId: string, courseId: string): Promise<CourseEnrolment>;
  unenrol(userId: string, courseId: string): Promise<boolean>;
  listEnrolments(userId: string): Promise<CourseEnrolment[]>;
  recordAudit(
    actorId: string,
    action: string,
    targetType: string,
    targetId: string,
    details?: Record<string, unknown>,
  ): Promise<AuditLogEntry>;
  listAudits(): Promise<AuditLogEntry[]>;
}

const INITIAL_COURSES: CourseRecord[] = [
  {
    id: 'course-ts-fullstack',
    title: 'Full-Stack TypeScript & API Engineering',
    slug: 'full-stack-typescript-api',
    summary:
      'Build modular REST APIs with Express, Zod, MongoDB, and React with strict TypeScript contracts.',
    streamId: 'stream-computer-science',
    specializationId: 'spec-cs-software-ai',
    isStandalone: true,
    durationHours: 24,
    difficulty: 'intermediate',
    skills: ['TypeScript', 'Express.js', 'Zod', 'MongoDB', 'React'],
    qualifications: ['FOCUSLY Verified Skill Path'],
    prerequisites: ['Basic JavaScript'],
    concepts: [
      { id: 'concept-ts-types', name: 'TypeScript Strict Modeling' },
      { id: 'concept-zod-validation', name: 'Runtime Schema Validation' },
      { id: 'concept-rest-auth', name: 'Stateless JWT & RBAC' },
    ],
    modules: [
      {
        id: 'mod-ts-1',
        title: 'Foundations of Type-Safe APIs',
        lessons: [
          {
            id: 'les-ts-1',
            title: 'Designing Shared Contracts with Zod',
            durationMinutes: 25,
            conceptIds: ['concept-ts-types', 'concept-zod-validation'],
          },
          {
            id: 'les-ts-2',
            title: 'Authentication & Ownership Guards',
            durationMinutes: 30,
            conceptIds: ['concept-rest-auth'],
          },
        ],
      },
    ],
    publishingState: 'published',
    region: 'Global',
    currency: 'USD',
    estimatedCost: 0,
    source: 'FOCUSLY Initial Seed Curriculum',
    lastReviewedAt: '2026-12-01T00:00:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'course-mern-react',
    title: 'MERN Stack Web Engineering',
    slug: 'mern-stack-web-engineering',
    summary:
      'Build responsive React frontends, Express APIs, and MongoDB data models for production web apps.',
    streamId: 'stream-computer-science',
    specializationId: 'spec-cs-mern',
    isStandalone: false,
    durationHours: 30,
    difficulty: 'beginner',
    skills: ['JavaScript', 'React', 'Node.js', 'MongoDB'],
    qualifications: ['FOCUSLY MERN Track'],
    prerequisites: ['HTML & CSS Basics'],
    concepts: [
      { id: 'concept-react-state', name: 'React Components & State' },
      { id: 'concept-mongo-crud', name: 'MongoDB Schema & CRUD' },
    ],
    modules: [
      {
        id: 'mod-mern-1',
        title: 'Modern React & Express Foundations',
        lessons: [
          {
            id: 'les-mern-1',
            title: 'Building Interactive React Components',
            durationMinutes: 25,
            conceptIds: ['concept-react-state'],
          },
        ],
      },
    ],
    publishingState: 'published',
    region: 'Global',
    currency: 'USD',
    estimatedCost: 0,
    source: 'FOCUSLY Initial Seed Curriculum',
    lastReviewedAt: '2026-12-01T00:00:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'course-aiml-python',
    title: 'Python, Data Science & Machine Learning',
    slug: 'python-data-science-ml',
    summary:
      'Master Python, NumPy, Pandas, supervised learning, neural networks, and RAG fundamentals.',
    streamId: 'stream-computer-science',
    specializationId: 'spec-cs-aiml',
    isStandalone: true,
    durationHours: 28,
    difficulty: 'intermediate',
    skills: ['Python', 'NumPy', 'Pandas', 'Machine Learning'],
    qualifications: ['FOCUSLY AI/ML Track'],
    prerequisites: ['Basic Programming'],
    concepts: [
      { id: 'concept-ml-prep', name: 'Data Preprocessing & Feature Engineering' },
      { id: 'concept-ml-eval', name: 'Model Training & Evaluation' },
    ],
    modules: [
      {
        id: 'mod-aiml-1',
        title: 'Python Data Workflows',
        lessons: [
          {
            id: 'les-aiml-1',
            title: 'NumPy & Pandas Data Pipelines',
            durationMinutes: 25,
            conceptIds: ['concept-ml-prep'],
          },
        ],
      },
    ],
    publishingState: 'published',
    region: 'Global',
    currency: 'USD',
    estimatedCost: 0,
    source: 'FOCUSLY Initial Seed Curriculum',
    lastReviewedAt: '2026-12-01T00:00:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'course-cloud-devops',
    title: 'Cloud Computing, Docker & Kubernetes',
    slug: 'cloud-computing-docker-k8s',
    summary:
      'Learn Linux administration, containerization with Docker, CI/CD pipelines, and Kubernetes.',
    streamId: 'stream-computer-science',
    specializationId: 'spec-cs-cloud-devops',
    isStandalone: false,
    durationHours: 26,
    difficulty: 'intermediate',
    skills: ['Linux', 'Docker', 'Kubernetes', 'CI/CD'],
    qualifications: ['FOCUSLY Cloud & DevOps Track'],
    prerequisites: ['Command Line Basics'],
    concepts: [
      { id: 'concept-docker-containers', name: 'Containers & Dockerfiles' },
      { id: 'concept-cicd', name: 'Automated CI/CD Pipelines' },
    ],
    modules: [
      {
        id: 'mod-cloud-1',
        title: 'Linux & Container Foundations',
        lessons: [
          {
            id: 'les-cloud-1',
            title: 'Containerizing Services with Docker',
            durationMinutes: 25,
            conceptIds: ['concept-docker-containers'],
          },
        ],
      },
    ],
    publishingState: 'published',
    region: 'Global',
    currency: 'USD',
    estimatedCost: 0,
    source: 'FOCUSLY Initial Seed Curriculum',
    lastReviewedAt: '2026-12-01T00:00:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'course-cybersecurity',
    title: 'Network & Web Application Security',
    slug: 'network-web-app-security',
    summary:
      'Understand networking defense, OWASP Top 10, authentication security, and authorized lab testing.',
    streamId: 'stream-computer-science',
    specializationId: 'spec-cs-cybersecurity',
    isStandalone: true,
    durationHours: 22,
    difficulty: 'beginner',
    skills: ['Networking', 'Linux', 'OWASP Top 10', 'Web Security'],
    qualifications: ['FOCUSLY Cybersecurity Track'],
    prerequisites: ['Basic Computer Networking'],
    concepts: [
      { id: 'concept-owasp', name: 'OWASP Top 10 Vulnerabilities' },
      { id: 'concept-net-sec', name: 'Network Defense Basics' },
    ],
    modules: [
      {
        id: 'mod-sec-1',
        title: 'Defensive Security Foundations',
        lessons: [
          {
            id: 'les-sec-1',
            title: 'Securing Web Auth & Inputs',
            durationMinutes: 25,
            conceptIds: ['concept-owasp'],
          },
        ],
      },
    ],
    publishingState: 'published',
    region: 'Global',
    currency: 'USD',
    estimatedCost: 0,
    source: 'FOCUSLY Initial Seed Curriculum',
    lastReviewedAt: '2026-12-01T00:00:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
];

export class InMemoryCatalogueRepository implements CatalogueRepository {
  private readonly streams: StreamSummary[] = [...INITIAL_STREAMS];
  private readonly specializations: SpecializationSummary[] = [...INITIAL_SPECIALIZATIONS];
  private readonly careers: CareerPathSummary[] = [...INITIAL_CAREER_PATHS];
  private readonly courses: CourseRecord[] = [...INITIAL_COURSES];
  private readonly enrolments: CourseEnrolment[] = [];
  private readonly audits: AuditLogEntry[] = [];

  async listStreams(): Promise<StreamSummary[]> {
    return [...this.streams];
  }

  async createStream(input: StreamInput): Promise<StreamSummary> {
    const stream: StreamSummary = {
      id: input.id ?? `stream-${input.slug}`,
      slug: input.slug,
      name: input.name,
      description: input.description,
      typicalDuration: input.typicalDuration,
    };
    this.streams.push(stream);
    return stream;
  }

  async listSpecializations(streamId: string): Promise<SpecializationSummary[]> {
    return this.specializations.filter((s) => s.streamId === streamId);
  }

  async createSpecialization(input: SpecializationInput): Promise<SpecializationSummary> {
    const spec: SpecializationSummary = {
      id: input.id ?? `spec-${crypto.randomUUID().slice(0, 8)}`,
      streamId: input.streamId,
      name: input.name,
      description: input.description,
    };
    this.specializations.push(spec);
    return spec;
  }

  async listCareers(specializationId: string): Promise<CareerPathSummary[]> {
    return this.careers.filter((c) => c.specializationId === specializationId);
  }

  async createCareer(input: CareerPathInput): Promise<CareerPathSummary> {
    const career: CareerPathSummary = {
      id: input.id ?? `career-${crypto.randomUUID().slice(0, 8)}`,
      specializationId: input.specializationId,
      title: input.title,
      description: input.description,
      region: input.region,
    };
    this.careers.push(career);
    return career;
  }

  async listCourses(filter: CourseFilter): Promise<CourseRecord[]> {
    return this.courses.filter((course) => {
      if (!filter.includeUnpublished && course.publishingState !== 'published') return false;
      if (filter.streamId && course.streamId !== filter.streamId) return false;
      if (filter.standalone === true && !course.isStandalone) return false;
      if (filter.difficulty && course.difficulty !== filter.difficulty) return false;
      if (filter.q) {
        const needle = filter.q.toLowerCase();
        const haystack =
          `${course.title} ${course.summary} ${course.skills.join(' ')}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }

  async findCourseById(id: string): Promise<CourseRecord | null> {
    return this.courses.find((c) => c.id === id) ?? null;
  }

  async createCourse(input: CourseInput): Promise<CourseRecord> {
    const now = new Date().toISOString();
    const record: CourseRecord = {
      ...input,
      id: `course-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: now,
      updatedAt: now,
    };
    this.courses.push(record);
    return record;
  }

  async updateCourse(id: string, patch: CourseUpdateInput): Promise<CourseRecord | null> {
    const idx = this.courses.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    const existing = this.courses[idx]!;
    const updated: CourseRecord = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.courses[idx] = updated;
    return updated;
  }

  async enrol(userId: string, courseId: string): Promise<CourseEnrolment> {
    const existing = this.enrolments.find((e) => e.userId === userId && e.courseId === courseId);
    if (existing) return existing;
    const record: CourseEnrolment = {
      id: crypto.randomUUID(),
      userId,
      courseId,
      enrolledAt: new Date().toISOString(),
      status: 'active',
    };
    this.enrolments.push(record);
    return record;
  }

  async unenrol(userId: string, courseId: string): Promise<boolean> {
    const idx = this.enrolments.findIndex((e) => e.userId === userId && e.courseId === courseId);
    if (idx === -1) return false;
    this.enrolments.splice(idx, 1);
    return true;
  }

  async listEnrolments(userId: string): Promise<CourseEnrolment[]> {
    return this.enrolments.filter((e) => e.userId === userId);
  }

  async recordAudit(
    actorId: string,
    action: string,
    targetType: string,
    targetId: string,
    details: Record<string, unknown> = {},
  ): Promise<AuditLogEntry> {
    const entry: AuditLogEntry = {
      id: crypto.randomUUID(),
      actorId,
      action,
      targetType,
      targetId,
      details,
      createdAt: new Date().toISOString(),
    };
    this.audits.unshift(entry);
    return entry;
  }

  async listAudits(): Promise<AuditLogEntry[]> {
    return [...this.audits];
  }
}
