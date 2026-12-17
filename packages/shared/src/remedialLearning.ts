import { z } from 'zod';
import { CONCEPT_UNDERSTANDING_LEVELS } from './postLessonAssessment.js';

export const LEARNING_TODO_PRIORITIES = ['high', 'medium', 'low'] as const;
export type LearningTodoPriority = (typeof LEARNING_TODO_PRIORITIES)[number];

export const LEARNING_TODO_STATUSES = ['pending', 'in_progress', 'completed'] as const;
export type LearningTodoStatus = (typeof LEARNING_TODO_STATUSES)[number];

export const learningTodoTaskSchema = z.object({
  id: z.string().min(1),
  studentId: z.string().min(1),
  sourceAssessmentId: z.string().min(1),
  lessonTitle: z.string().min(1),
  topicName: z.string().min(1),
  title: z.string().min(1),
  reason: z.string().min(1),
  currentUnderstandingLevel: z.enum(CONCEPT_UNDERSTANDING_LEVELS),
  priority: z.enum(LEARNING_TODO_PRIORITIES),
  recommendedTeachingApproach: z.string().min(1),
  status: z.enum(LEARNING_TODO_STATUSES),
  previousExplanationsUsed: z.array(z.string()).default([]),
  attempts: z.number().int().nonnegative().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type LearningTodoTask = z.infer<typeof learningTodoTaskSchema>;

export interface RemedialTeachingStep {
  taskId: string;
  topicName: string;
  stepNumber: number;
  explanation: string;
  realWorldAnalogy: string;
  practicalExample: string;
  checkQuestion: string;
  adaptedFromStudentResponse?: string;
  sceneInstruction?: VisualSceneInstruction;
  videos?: RankedVideoRecommendation[];
  videoStatus?: 'ok' | 'unavailable';
  videoFallbackMessage?: string;
  optimizedVideoQuery?: string;
}

export interface RemedialQuestion {
  id: string;
  topicName: string;
  type: 'mcq' | 'short_answer';
  prompt: string;
  options?: Array<{ id: string; text: string }>;
  correctOptionId?: string;
  explanation: string;
}

export interface PublicRemedialQuestion {
  id: string;
  topicName: string;
  type: 'mcq' | 'short_answer';
  prompt: string;
  options?: Array<{ id: string; text: string }>;
}

export const teachRemedialInputSchema = z.object({
  studentResponse: z.string().max(2000).optional(),
});

export const submitRemedialReassessmentSchema = z.object({
  timeSpentSeconds: z.number().min(0).max(3600).default(30),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedOptionId: z.string().optional(),
        textAnswer: z.string().max(4000).optional(),
      }),
    )
    .min(1),
});

export type SubmitRemedialReassessmentInput = z.infer<typeof submitRemedialReassessmentSchema>;

export const updateWorkingPreferenceSchema = z.object({
  workingLearningPreference: z.string().trim().min(3).max(160),
});

export interface StudentAdaptiveProfile {
  studentId: string;
  conceptsMastered: string[];
  conceptsRequiringRevision: string[];
  previousScores: number[];
  currentScorePercentage: number;
  performanceImprovementDelta: number;
  repeatedMistakes: Array<{ concept: string; count: number; lastMistake: string }>;
  attemptsByConcept: Record<string, number>;
  timeByConceptSeconds: Record<string, number>;
  workingLearningPreference: string;
  preferenceNote: string;
  updatedAt: string;
}

export interface RemedialReassessmentComparison {
  task: LearningTodoTask;
  previousScorePercentage: number;
  currentScorePercentage: number;
  improvementDelta: number;
  understandingSufficient: boolean;
  feedbackSummary: string;
  nextStepRecommendation: string;
  profile: StudentAdaptiveProfile;
}

export const VISUAL_SCENE_TYPES = [
  'java_classes_objects',
  'java_inheritance',
  'java_polymorphism',
  'database_concepts',
  'computer_networks',
] as const;
export type VisualSceneType = (typeof VISUAL_SCENE_TYPES)[number];

export const visualSceneNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(80),
  sublabel: z.string().max(160).optional(),
  kind: z.enum(['blueprint', 'instance', 'parent', 'child', 'interface', 'table', 'device']),
  color: z.string().min(3).max(24),
  position: z.tuple([z.number(), z.number(), z.number()]),
  properties: z.array(z.string()).default([]),
  methods: z.array(z.string()).default([]),
});

export const visualSceneEdgeSchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().max(60).optional(),
  animatedPacket: z.boolean().default(true),
});

export const visualSceneStageSchema = z.object({
  stageIndex: z.number().int().min(0),
  label: z.string().min(1),
  narration: z.string().min(5),
  highlightIds: z.array(z.string()).default([]),
});

export const visualSceneInstructionSchema = z.object({
  sceneType: z.enum(VISUAL_SCENE_TYPES),
  title: z.string().min(2),
  summary: z.string().min(5),
  nodes: z.array(visualSceneNodeSchema).min(2),
  edges: z.array(visualSceneEdgeSchema).default([]),
  stages: z.array(visualSceneStageSchema).min(1),
});

export type VisualSceneNode = z.infer<typeof visualSceneNodeSchema>;
export type VisualSceneEdge = z.infer<typeof visualSceneEdgeSchema>;
export type VisualSceneStage = z.infer<typeof visualSceneStageSchema>;
export type VisualSceneInstruction = z.infer<typeof visualSceneInstructionSchema>;

export const rankedVideoRecommendationSchema = z.object({
  videoId: z.string().min(1),
  title: z.string().min(1),
  channelTitle: z.string().min(1),
  durationLabel: z.string().min(1),
  thumbnailUrl: z.string().url(),
  watchUrl: z.string().url(),
  recommendationReason: z.string().min(5),
  relevanceScore: z.number().min(0).max(100),
  viewCount: z.number().int().nonnegative().optional(),
  likeCount: z.number().int().nonnegative().optional(),
});

export type RankedVideoRecommendation = z.infer<typeof rankedVideoRecommendationSchema>;
