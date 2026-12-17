import { z } from 'zod';

/** Supported closed-beta telemetry event types. */
export const betaMetricEventTypeSchema = z.enum([
  'onboarding_started',
  'onboarding_completed',
  'diagnostic_completed',
  'lesson_started',
  'lesson_completed',
  'mastery_updated',
  'ai_tutor_turn',
  'accessibility_check',
]);

export type BetaMetricEventType = z.infer<typeof betaMetricEventTypeSchema>;

/** Request payload for recording a closed-beta KPI event. */
export const createBetaMetricEventSchema = z.object({
  eventType: betaMetricEventTypeSchema,
  courseId: z.string().min(1).max(120).optional(),
  latencyMs: z.number().nonnegative().max(120000).optional(),
  estimatedCostUsd: z.number().nonnegative().max(50).optional(),
  masteryDelta: z.number().min(-1).max(1).optional(),
  accessibilityPassed: z.boolean().optional(),
  diagnosticReliable: z.boolean().optional(),
  metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});

export type CreateBetaMetricEventInput = z.infer<typeof createBetaMetricEventSchema>;

export const betaMetricEventSchema = createBetaMetricEventSchema.extend({
  id: z.string(),
  userId: z.string(),
  recordedAt: z.string().datetime(),
});

export type BetaMetricEvent = z.infer<typeof betaMetricEventSchema>;

/** Review status for flagged AI tutor hallucinations or grounding issues. */
export const aiHallucinationReviewStatusSchema = z.enum([
  'open',
  'verified_hallucination',
  'false_positive',
  'resolved',
]);

export type AiHallucinationReviewStatus = z.infer<typeof aiHallucinationReviewStatusSchema>;

/** Request payload for flagging an AI response for hallucination review. */
export const createAiHallucinationReviewSchema = z.object({
  courseId: z.string().min(1).max(120).optional(),
  promptExcerpt: z.string().min(3).max(500),
  responseExcerpt: z.string().min(3).max(1000),
  reason: z.string().min(5).max(500),
});

export type CreateAiHallucinationReviewInput = z.infer<typeof createAiHallucinationReviewSchema>;

/** Admin update payload for resolving an AI hallucination review. */
export const resolveAiHallucinationReviewSchema = z.object({
  status: aiHallucinationReviewStatusSchema,
  resolutionNotes: z.string().min(3).max(500),
});

export type ResolveAiHallucinationReviewInput = z.infer<typeof resolveAiHallucinationReviewSchema>;

export const aiHallucinationReviewSchema = createAiHallucinationReviewSchema.extend({
  id: z.string(),
  reportedByUserId: z.string(),
  status: aiHallucinationReviewStatusSchema,
  resolutionNotes: z.string().optional(),
  reviewedByUserId: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type AiHallucinationReview = z.infer<typeof aiHallucinationReviewSchema>;

/** Aggregated closed-beta KPI summary and expansion gate evaluation. */
export const betaReleaseSummarySchema = z.object({
  generatedAt: z.string().datetime(),
  activeLearners: z.number().int().nonnegative(),
  onboardingCompletionRate: z.number().min(0).max(1),
  diagnosticCompletionCount: z.number().int().nonnegative(),
  diagnosticReliabilityRate: z.number().min(0).max(1),
  lessonCompletionRate: z.number().min(0).max(1),
  averageMasteryGain: z.number(),
  aiMedianLatencyMs: z.number().nonnegative(),
  estimatedCostPerLearnerUsd: z.number().nonnegative(),
  accessibilityPassRate: z.number().min(0).max(1),
  openHallucinationFlags: z.number().int().nonnegative(),
  totalHallucinationFlags: z.number().int().nonnegative(),
  readyForExpansion: z.boolean(),
});

export type BetaReleaseSummary = z.infer<typeof betaReleaseSummarySchema>;
