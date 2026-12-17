import { z } from 'zod';

export const QUESTION_DIFFICULTIES = ['easy', 'medium', 'difficult'] as const;
export type QuestionDifficulty = (typeof QUESTION_DIFFICULTIES)[number];

export const QUESTION_TYPES = ['mcq', 'short_answer'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const rubricCriterionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(2),
  keywords: z.array(z.string().min(1)).min(1),
  maxPoints: z.number().positive(),
});

export const questionOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

export const createQuestionSchema = z.object({
  courseId: z.string().min(1),
  conceptId: z.string().min(1),
  conceptName: z.string().min(1),
  version: z.number().int().positive().default(1),
  difficulty: z.enum(QUESTION_DIFFICULTIES),
  type: z.enum(QUESTION_TYPES),
  prompt: z.string().min(5),
  options: z.array(questionOptionSchema).optional(),
  correctOptionId: z.string().optional(),
  rubric: z
    .object({
      maxPoints: z.number().positive(),
      criteria: z.array(rubricCriterionSchema).min(1),
    })
    .optional(),
  explanation: z.string().min(3),
});

export const startDiagnosticSchema = z.object({
  courseId: z.string().min(1),
});

export const submitAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedOptionId: z.string().optional(),
        textAnswer: z.string().optional(),
      }),
    )
    .min(1),
});

/** Public question view returned to learners (answer keys stripped). */
export interface PublicAssessmentQuestion {
  id: string;
  courseId: string;
  conceptId: string;
  conceptName: string;
  version: number;
  difficulty: QuestionDifficulty;
  type: QuestionType;
  prompt: string;
  options?: Array<{ id: string; text: string }>;
  rubricSummary?: Array<{ id: string; label: string; maxPoints: number }>;
  maxPoints: number;
}

export interface DiagnosticAssessment {
  id: string;
  userId: string;
  courseId: string;
  assessmentVersion: number;
  status: 'in_progress' | 'completed';
  questions: PublicAssessmentQuestion[];
  createdAt: string;
}

export interface QuestionEvaluation {
  questionId: string;
  questionVersion: number;
  conceptId: string;
  conceptName: string;
  difficulty: QuestionDifficulty;
  type: QuestionType;
  rawAnswer: string;
  score: number;
  maxScore: number;
  reviewer: 'deterministic_engine' | 'rubric_engine';
  needsHumanReview: boolean;
  evidence: string;
  feedback: string;
}

export interface AssessmentAttempt {
  id: string;
  assessmentId: string;
  userId: string;
  courseId: string;
  assessmentVersion: number;
  totalScore: number;
  maxScore: number;
  percentage: number;
  evaluations: QuestionEvaluation[];
  conceptBreakdown: Array<{
    conceptId: string;
    conceptName: string;
    score: number;
    maxScore: number;
    level: 'strength' | 'developing' | 'gap';
  }>;
  submittedAt: string;
}

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type StartDiagnosticInput = z.infer<typeof startDiagnosticSchema>;
export type SubmitAttemptInput = z.infer<typeof submitAttemptSchema>;
