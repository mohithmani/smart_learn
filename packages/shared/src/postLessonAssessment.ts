import { z } from 'zod';

export const POST_LESSON_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type PostLessonDifficulty = (typeof POST_LESSON_DIFFICULTIES)[number];

export const CONCEPT_UNDERSTANDING_LEVELS = [
  'Mastered',
  'Good Understanding',
  'Needs More Practice',
  'Poor Understanding',
  'Not Yet Understood',
] as const;
export type ConceptUnderstandingLevel = (typeof CONCEPT_UNDERSTANDING_LEVELS)[number];

export const postLessonQuestionSchema = z.object({
  id: z.string().min(1),
  difficulty: z.enum(POST_LESSON_DIFFICULTIES),
  type: z.enum(['mcq', 'fill_blank', 'short_answer', 'practical_scenario']),
  conceptName: z.string().min(1),
  prompt: z.string().min(5),
  options: z.array(z.object({ id: z.string(), text: z.string() })).optional(),
  correctOptionId: z.string().optional(),
  expectedAnswer: z.string().optional(),
  explanation: z.string().min(3),
});

export type PostLessonQuestion = z.infer<typeof postLessonQuestionSchema>;

export const publicPostLessonQuestionSchema = postLessonQuestionSchema.omit({
  correctOptionId: true,
  expectedAnswer: true,
  explanation: true,
});

export type PublicPostLessonQuestion = z.infer<typeof publicPostLessonQuestionSchema>;

export const postLessonAnswerInputSchema = z.object({
  questionId: z.string().min(1),
  selectedOptionId: z.string().optional(),
  textAnswer: z.string().max(4000).optional(),
  timeSpentSeconds: z.number().min(0).max(3600).default(15),
});

export type PostLessonAnswerInput = z.infer<typeof postLessonAnswerInputSchema>;

export const submitPostLessonAssessmentSchema = z.object({
  totalTimeSeconds: z.number().min(0).max(36000).default(0),
  answers: z.array(postLessonAnswerInputSchema).min(1),
});

export type SubmitPostLessonAssessmentInput = z.infer<typeof submitPostLessonAssessmentSchema>;

export interface PostLessonQuestionEvaluation {
  questionId: string;
  conceptName: string;
  difficulty: PostLessonDifficulty;
  score: number;
  maxScore: number;
  isCorrect: boolean;
  timeSpentSeconds: number;
  explanation: string;
  misconception?: string;
}

export interface ConceptPerformanceResult {
  concept: string;
  result: ConceptUnderstandingLevel;
  scorePercentage: number;
  averageTimeSeconds: number;
}

export interface PostLessonScores {
  easyScore: number;
  mediumScore: number;
  hardScore: number;
  totalScore: number;
  maxScore: 30;
  percentage: number;
}

export interface PostLessonAssessmentRecord {
  id: string;
  studentId: string;
  sessionId: string;
  lessonId: string;
  lessonTitle: string;
  conceptsCovered: string[];
  questions: PostLessonQuestion[];
  status: 'ready' | 'submitted';
  answers?: PostLessonAnswerInput[];
  totalTimeSeconds?: number;
  scores?: PostLessonScores;
  evaluations?: PostLessonQuestionEvaluation[];
  conceptPerformance?: ConceptPerformanceResult[];
  strengths?: string[];
  weakAreas?: string[];
  timeAnalysis?: string;
  createdAt: string;
  assessedAt?: string;
}

export interface PublicPostLessonAssessmentRecord extends Omit<
  PostLessonAssessmentRecord,
  'questions'
> {
  questions: PublicPostLessonQuestion[];
}

export interface PostLessonDashboardSummary {
  totalAssessments: number;
  overallAveragePercentage: number;
  latestScores: PostLessonScores | null;
  totalTimeSeconds: number;
  conceptPerformance: ConceptPerformanceResult[];
  strengths: string[];
  weakAreas: string[];
  history: PublicPostLessonAssessmentRecord[];
}
