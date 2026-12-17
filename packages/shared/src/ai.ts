import { z } from 'zod';

export const AI_TASK_TYPES = ['tutor', 'explanation', 'assessment_draft'] as const;
export type AiTaskType = (typeof AI_TASK_TYPES)[number];

export const tutorMessageInputSchema = z.object({
  task: z.enum(AI_TASK_TYPES).default('tutor'),
  courseId: z.string().trim().optional(),
  conceptId: z.string().trim().optional(),
  topic: z.string().trim().max(160).optional(),
  question: z.string().trim().min(2, 'Please enter a question').max(2000),
  consentToAiProcessing: z.boolean(),
  allowExternalCloud: z.boolean().default(false),
});

export const structuredAiOutputSchema = z.object({
  answer: z.string().min(1),
  confidence: z.enum(['high', 'medium', 'low']).default('medium'),
  limitations: z
    .string()
    .nullish()
    .transform((v) => v ?? 'Verify with course materials and instructor guidance.'),
  nextAction: z
    .string()
    .nullish()
    .transform((v) => v ?? 'Review the related concept checkpoint.'),
  citations: z
    .preprocess(
      (v) => (v == null ? [] : v),
      z.array(
        z.object({
          title: z.string(),
          url: z
            .string()
            .nullish()
            .transform((v) => v ?? undefined),
        }),
      ),
    )
    .default([]),
  realWorldExample: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined),
  relatedImages: z
    .preprocess(
      (v) => (v == null ? [] : v),
      z.array(
        z.object({
          title: z.string(),
          imageUrl: z.string(),
          sourceUrl: z.string(),
          sourceName: z.string(),
        }),
      ),
    )
    .default([]),
  conceptDeviation: z
    .boolean()
    .nullish()
    .transform((v) => v ?? undefined),
  deviationReason: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined),
});

export interface TutorMessageResponse {
  provider: 'ollama-gemma' | 'gemini';
  model: string;
  promptVersion: string;
  output: z.infer<typeof structuredAiOutputSchema>;
  telemetry: {
    estimatedTokens: number;
    remainingBudget: number;
    latencyMs: number;
  };
}

export type TutorMessageInput = z.infer<typeof tutorMessageInputSchema>;
export type StructuredAiOutput = z.infer<typeof structuredAiOutputSchema>;

export const AI_ROUTER_MODES = ['DIRECT_MODE', 'OPTIMIZED_MODE', 'RESEARCH_MODE'] as const;
export type AiRouterMode = (typeof AI_ROUTER_MODES)[number];

export const AI_ROUTER_TASK_TYPES = [
  'basic_explanation',
  'deep_explanation',
  'follow_up',
  'java_code_example',
  'whiteboard_diagram',
  'practice_questions',
  'easy_assessment',
  'medium_assessment',
  'hard_assessment',
  'answer_evaluation',
  'complex_lesson',
  'difficult_concept',
  'multiple_approaches',
  'complex_request',
  'current_tech_info',
  'youtube_resources',
  'updated_docs',
  'external_materials',
] as const;
export type AiRouterTaskType = (typeof AI_ROUTER_TASK_TYPES)[number];

export const aiRouterRequestSchema = z.object({
  topic: z.string().trim().min(2).max(160),
  taskType: z.enum(AI_ROUTER_TASK_TYPES),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  question: z.string().trim().min(2).max(2000),
  courseId: z.string().trim().optional(),
  consentToAiProcessing: z.boolean(),
  allowExternalCloud: z.boolean().default(false),
});

export type AiRouterRequestInput = z.infer<typeof aiRouterRequestSchema>;

export const aiRouterConfigUpdateSchema = z.object({
  taskRoutes: z.record(z.enum(AI_ROUTER_TASK_TYPES), z.enum(AI_ROUTER_MODES)).optional(),
  maxValidationRetries: z.number().int().min(0).max(3).optional(),
  enablePromptCaching: z.boolean().optional(),
});

export type AiRouterConfigUpdate = z.infer<typeof aiRouterConfigUpdateSchema>;

export interface AiRouterConfig {
  outputSchemaVersion: string;
  systemPromptVersion: string;
  maxValidationRetries: number;
  enablePromptCaching: boolean;
  taskRoutes: Record<AiRouterTaskType, AiRouterMode>;
}

export interface AiRouterResponse {
  mode: AiRouterMode;
  provider: 'ollama-gemma' | 'gemini' | 'search+ollama-gemma' | 'search+gemini';
  model: string;
  usedGemini: boolean;
  usedFallbackTemplate: boolean;
  cacheHit: boolean;
  validationAttempts: number;
  output: StructuredAiOutput;
  telemetry: {
    processingTimeMs: number;
    ollamaGenerationMs: number;
    estimatedTokens: number;
  };
}

export interface AiRouterMetrics {
  totalRequests: number;
  modeCounts: Record<AiRouterMode, number>;
  geminiApiCalls: number;
  ollamaCalls: number;
  cacheHits: number;
  cacheMisses: number;
  cacheHitRate: number;
  validationFailures: number;
  apiErrors: number;
  averageProcessingTimeMs: number;
  averageOllamaGenerationMs: number;
  totalEstimatedTokens: number;
  recentEvents: Array<{
    timestamp: string;
    mode: AiRouterMode;
    taskType: AiRouterTaskType;
    usedGemini: boolean;
    cacheHit: boolean;
    usedFallbackTemplate: boolean;
    processingTimeMs: number;
    ollamaGenerationMs: number;
  }>;
}
