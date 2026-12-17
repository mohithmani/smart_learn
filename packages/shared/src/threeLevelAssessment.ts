import { z } from 'zod';

export const THREE_LEVEL_DIFFICULTIES = ['easy', 'medium', 'difficult'] as const;
export type ThreeLevelDifficulty = (typeof THREE_LEVEL_DIFFICULTIES)[number];

export const THREE_LEVEL_QUESTION_TYPES = [
  'mcq',
  'multi_select',
  'fill_blank',
  'short_answer',
  'practical_scenario',
  'technical_problem',
] as const;
export type ThreeLevelQuestionType = (typeof THREE_LEVEL_QUESTION_TYPES)[number];

export const threeLevelOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

export const generatedQuestionSchema = z.object({
  id: z.string().min(1),
  level: z.enum(THREE_LEVEL_DIFFICULTIES),
  questionNumber: z.number().int().min(1).max(10),
  type: z.enum(THREE_LEVEL_QUESTION_TYPES),
  conceptId: z.string().min(1),
  conceptName: z.string().min(1),
  prompt: z.string().min(5),
  options: z.array(threeLevelOptionSchema).optional(),
  correctOptionIds: z.array(z.string()).optional(),
  expectedAnswer: z.string().optional(),
  evaluationRubric: z.string().optional(),
  explanation: z.string().min(3),
});

export type GeneratedThreeLevelQuestion = z.infer<typeof generatedQuestionSchema>;

export const publicThreeLevelQuestionSchema = generatedQuestionSchema.omit({
  correctOptionIds: true,
  expectedAnswer: true,
  evaluationRubric: true,
  explanation: true,
});

export type PublicThreeLevelQuestion = z.infer<typeof publicThreeLevelQuestionSchema>;

export const threeLevelAnswerSchema = z.object({
  questionId: z.string().min(1),
  selectedOptionIds: z.array(z.string()).optional(),
  textAnswer: z.string().max(4000).optional(),
});

export type ThreeLevelAnswer = z.infer<typeof threeLevelAnswerSchema>;

export const startThreeLevelAssessmentSchema = z.object({
  specializationId: z.string().min(1),
  selectedConceptIds: z.array(z.string().min(1)).default([]),
  additionalKnowledge: z.string().max(3000).default(''),
  weeklyHours: z.coerce.number().int().min(1).max(80).default(8),
  forceNew: z.boolean().optional().default(false),
});

export type StartThreeLevelAssessmentInput = z.infer<typeof startThreeLevelAssessmentSchema>;

export const saveThreeLevelAnswersSchema = z.object({
  level: z.enum(THREE_LEVEL_DIFFICULTIES),
  currentQuestionIndex: z.number().int().min(0).max(9),
  answers: z.record(z.string(), threeLevelAnswerSchema),
});

export type SaveThreeLevelAnswersInput = z.infer<typeof saveThreeLevelAnswersSchema>;

export interface QuestionEvaluationResult {
  questionId: string;
  conceptId: string;
  conceptName: string;
  score: number;
  maxScore: number;
  isCorrect: boolean;
  evaluationMethod: 'deterministic' | 'gemma_rubric';
  feedback: string;
  insufficientEvidence: boolean;
}

export interface LevelEvaluationSummary {
  level: ThreeLevelDifficulty;
  score: number;
  maxScore: number;
  evaluatedAt: string;
  questionResults: QuestionEvaluationResult[];
}

export interface ConceptPerformanceItem {
  conceptId: string;
  conceptName: string;
  topicId: string;
  scorePercentage: number;
  status: 'understood' | 'partial' | 'needs_improvement' | 'insufficient_evidence';
}

export interface ThreeLevelFinalReport {
  easyScore: number;
  mediumScore: number;
  difficultScore: number;
  totalScore: number;
  maxScore: 30;
  understoodConcepts: ConceptPerformanceItem[];
  partialConcepts: ConceptPerformanceItem[];
  needsImprovementConcepts: ConceptPerformanceItem[];
  insufficientEvidenceConcepts: ConceptPerformanceItem[];
  strengths: string[];
  knowledgeGaps: string[];
  recommendedStartingTopicId: string;
  recommendedStartingTopicTitle: string;
}

export type ThreeLevelSessionStatus =
  | 'easy_in_progress'
  | 'easy_completed'
  | 'medium_in_progress'
  | 'medium_completed'
  | 'difficult_in_progress'
  | 'completed';

export interface ThreeLevelLevelState {
  questions: GeneratedThreeLevelQuestion[];
  answers: Record<string, ThreeLevelAnswer>;
  evaluation?: LevelEvaluationSummary;
  generationSource: 'gemini' | 'ollama-gemma' | 'syllabus-synthesized';
}

export interface ThreeLevelAssessmentSession {
  id: string;
  userId: string;
  domainId: string;
  specializationId: string;
  specializationName: string;
  selectedConceptIds: string[];
  additionalKnowledge: string;
  weeklyHours: number;
  status: ThreeLevelSessionStatus;
  currentLevel: ThreeLevelDifficulty;
  currentQuestionIndex: number;
  levels: {
    easy: ThreeLevelLevelState;
    medium: ThreeLevelLevelState;
    difficult: ThreeLevelLevelState;
  };
  finalReport?: ThreeLevelFinalReport;
  generatedRoadmapId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicThreeLevelAssessmentSession {
  id: string;
  userId: string;
  domainId: string;
  specializationId: string;
  specializationName: string;
  selectedConceptIds: string[];
  additionalKnowledge: string;
  weeklyHours: number;
  status: ThreeLevelSessionStatus;
  currentLevel: ThreeLevelDifficulty;
  currentQuestionIndex: number;
  levels: {
    easy: {
      questions: PublicThreeLevelQuestion[];
      answers: Record<string, ThreeLevelAnswer>;
      evaluation?: LevelEvaluationSummary;
      generationSource: 'gemini' | 'ollama-gemma' | 'syllabus-synthesized';
    };
    medium: {
      questions: PublicThreeLevelQuestion[];
      answers: Record<string, ThreeLevelAnswer>;
      evaluation?: LevelEvaluationSummary;
      generationSource: 'gemini' | 'ollama-gemma' | 'syllabus-synthesized';
    };
    difficult: {
      questions: PublicThreeLevelQuestion[];
      answers: Record<string, ThreeLevelAnswer>;
      evaluation?: LevelEvaluationSummary;
      generationSource: 'gemini' | 'ollama-gemma' | 'syllabus-synthesized';
    };
  };
  finalReport?: ThreeLevelFinalReport;
  generatedRoadmapId?: string;
  createdAt: string;
  updatedAt: string;
}
