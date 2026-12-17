import { z } from 'zod';

/** Base API version prefix for all FOCUSLY REST endpoints. */
export const API_PREFIX = '/api/v1' as const;

export * from './roles.js';

/** Standard API health check response schema. */
export const healthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string(),
  version: z.string(),
  timestamp: z.string().datetime(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export * from './ai.js';
export * from './assessment.js';
export * from './auth.js';
export * from './catalogue.js';
export * from './guidedLearning.js';
export * from './lesson.js';
export * from './mastery.js';
export * from './meetings.js';
export * from './multimodal.js';
export * from './opportunitiesAndGames.js';
export * from './postLessonAssessment.js';
export * from './profile.js';
export * from './rag.js';
export * from './remedialLearning.js';
export * from './roadmap.js';
export * from './submissions.js';
export * from './telemetry.js';
export * from './threeLevelAssessment.js';
export * from './video.js';
