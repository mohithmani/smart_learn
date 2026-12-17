import type {
  AssessmentAttempt,
  CreateQuestionInput,
  QuestionDifficulty,
  QuestionType,
} from '@focusly/shared';
import crypto from 'node:crypto';

export interface StoredQuestion {
  id: string;
  courseId: string;
  conceptId: string;
  conceptName: string;
  version: number;
  difficulty: QuestionDifficulty;
  type: QuestionType;
  prompt: string;
  options?: Array<{ id: string; text: string }>;
  correctOptionId?: string;
  rubric?: {
    maxPoints: number;
    criteria: Array<{ id: string; label: string; keywords: string[]; maxPoints: number }>;
  };
  explanation: string;
}

export interface StoredAssessment {
  id: string;
  userId: string;
  courseId: string;
  assessmentVersion: number;
  status: 'in_progress' | 'completed';
  questionIds: string[];
  createdAt: string;
}

export interface AssessmentRepository {
  listQuestionsByCourse(courseId: string): Promise<StoredQuestion[]>;
  findQuestionsByIds(ids: string[]): Promise<StoredQuestion[]>;
  createQuestion(input: CreateQuestionInput): Promise<StoredQuestion>;
  createAssessment(
    userId: string,
    courseId: string,
    questionIds: string[],
  ): Promise<StoredAssessment>;
  findAssessmentById(id: string): Promise<StoredAssessment | null>;
  markAssessmentCompleted(id: string): Promise<void>;
  saveAttempt(attempt: Omit<AssessmentAttempt, 'id'>): Promise<AssessmentAttempt>;
  listAttemptsByUser(userId: string): Promise<AssessmentAttempt[]>;
}

const SEED_QUESTIONS: StoredQuestion[] = [
  {
    id: 'q-ts-easy-1',
    courseId: 'course-ts-fullstack',
    conceptId: 'concept-ts-types',
    conceptName: 'TypeScript Strict Modeling',
    version: 1,
    difficulty: 'easy',
    type: 'mcq',
    prompt: 'Which TypeScript compiler option prevents implicit `any` types?',
    options: [
      { id: 'a', text: 'noImplicitAny / strict' },
      { id: 'b', text: 'skipLibCheck' },
      { id: 'c', text: 'sourceMap' },
    ],
    correctOptionId: 'a',
    explanation: 'Enabling strict (or noImplicitAny) requires explicit or inferred types.',
  },
  {
    id: 'q-ts-med-1',
    courseId: 'course-ts-fullstack',
    conceptId: 'concept-zod-validation',
    conceptName: 'Runtime Schema Validation',
    version: 1,
    difficulty: 'medium',
    type: 'mcq',
    prompt: 'Why is Zod used alongside TypeScript on Express API endpoints?',
    options: [
      {
        id: 'a',
        text: 'TypeScript types are erased at runtime, so Zod validates incoming JSON payloads',
      },
      { id: 'b', text: 'Zod replaces MongoDB indexes' },
      { id: 'c', text: 'Zod compiles CSS files' },
    ],
    correctOptionId: 'a',
    explanation: 'TypeScript checks compile-time types; Zod enforces runtime payload validation.',
  },
  {
    id: 'q-ts-diff-1',
    courseId: 'course-ts-fullstack',
    conceptId: 'concept-rest-auth',
    conceptName: 'Stateless JWT & RBAC',
    version: 1,
    difficulty: 'difficult',
    type: 'short_answer',
    prompt: 'Explain why refresh tokens should be stored in HttpOnly cookies and rotated on use.',
    rubric: {
      maxPoints: 4,
      criteria: [
        {
          id: 'crit-xss',
          label: 'Mentions XSS protection via HttpOnly',
          keywords: ['httponly', 'xss', 'script', 'javascript'],
          maxPoints: 2,
        },
        {
          id: 'crit-rotation',
          label: 'Mentions replay/theft mitigation via rotation or revocation',
          keywords: ['rotat', 'revoke', 'replay', 'reuse', 'stolen'],
          maxPoints: 2,
        },
      ],
    },
    explanation:
      'HttpOnly prevents client-side JS from reading refresh tokens (mitigating XSS), while rotation limits the window of a compromised token.',
  },
  {
    id: 'q-nurs-easy-1',
    courseId: 'course-nursing-triage',
    conceptId: 'concept-vitals',
    conceptName: 'Vital Signs Baseline',
    version: 1,
    difficulty: 'easy',
    type: 'mcq',
    prompt: 'Which measurement is part of a standard adult vital signs baseline?',
    options: [
      { id: 'a', text: 'Blood pressure, heart rate, respiratory rate, and temperature' },
      { id: 'b', text: 'Only body height' },
      { id: 'c', text: 'Hair color' },
    ],
    correctOptionId: 'a',
    explanation:
      'Standard vital signs include temperature, pulse, respiration, and blood pressure.',
  },
  {
    id: 'q-nurs-med-1',
    courseId: 'course-nursing-triage',
    conceptId: 'concept-hygiene',
    conceptName: 'Infection Prevention',
    version: 1,
    difficulty: 'medium',
    type: 'short_answer',
    prompt: 'Describe two key moments when hand hygiene is mandatory in clinical care.',
    rubric: {
      maxPoints: 2,
      criteria: [
        {
          id: 'crit-before',
          label: 'Before patient contact or aseptic procedure',
          keywords: ['before', 'patient', 'aseptic'],
          maxPoints: 1,
        },
        {
          id: 'crit-after',
          label: 'After patient contact or body fluid exposure',
          keywords: ['after', 'exposure', 'fluid', 'glove'],
          maxPoints: 1,
        },
      ],
    },
    explanation:
      'WHO 5 Moments include before patient contact/aseptic tasks and after contact/exposure.',
  },
  {
    id: 'q-fin-easy-1',
    courseId: 'course-financial-literacy',
    conceptId: 'concept-cashflow',
    conceptName: 'Cash Flow Statements',
    version: 1,
    difficulty: 'easy',
    type: 'mcq',
    prompt: 'Why can a profitable business still run out of cash?',
    options: [
      {
        id: 'a',
        text: 'Timing differences between revenue recognition and actual cash collection',
      },
      { id: 'b', text: 'Cash flow and profit are always identical' },
      { id: 'c', text: 'Expenses do not affect cash' },
    ],
    correctOptionId: 'a',
    explanation: 'Accrual profit does not guarantee immediate cash inflows.',
  },
];

export class InMemoryAssessmentRepository implements AssessmentRepository {
  private readonly questions: StoredQuestion[] = [...SEED_QUESTIONS];
  private readonly assessments = new Map<string, StoredAssessment>();
  private readonly attempts: AssessmentAttempt[] = [];

  async listQuestionsByCourse(courseId: string): Promise<StoredQuestion[]> {
    return this.questions.filter((q) => q.courseId === courseId);
  }

  async findQuestionsByIds(ids: string[]): Promise<StoredQuestion[]> {
    return ids
      .map((id) => this.questions.find((q) => q.id === id))
      .filter((q): q is StoredQuestion => Boolean(q));
  }

  async createQuestion(input: CreateQuestionInput): Promise<StoredQuestion> {
    const q: StoredQuestion = {
      ...input,
      id: `q-${crypto.randomUUID().slice(0, 8)}`,
    };
    this.questions.push(q);
    return q;
  }

  async createAssessment(
    userId: string,
    courseId: string,
    questionIds: string[],
  ): Promise<StoredAssessment> {
    const assessment: StoredAssessment = {
      id: `assess-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      courseId,
      assessmentVersion: 1,
      status: 'in_progress',
      questionIds,
      createdAt: new Date().toISOString(),
    };
    this.assessments.set(assessment.id, assessment);
    return assessment;
  }

  async findAssessmentById(id: string): Promise<StoredAssessment | null> {
    return this.assessments.get(id) ?? null;
  }

  async markAssessmentCompleted(id: string): Promise<void> {
    const existing = this.assessments.get(id);
    if (existing) {
      this.assessments.set(id, { ...existing, status: 'completed' });
    }
  }

  async saveAttempt(attempt: Omit<AssessmentAttempt, 'id'>): Promise<AssessmentAttempt> {
    const record: AssessmentAttempt = {
      ...attempt,
      id: `att-${crypto.randomUUID().slice(0, 8)}`,
    };
    this.attempts.unshift(record);
    return record;
  }

  async listAttemptsByUser(userId: string): Promise<AssessmentAttempt[]> {
    return this.attempts.filter((a) => a.userId === userId);
  }
}
