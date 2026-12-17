import {
  betaReleaseSummarySchema,
  createAiHallucinationReviewSchema,
  createBetaMetricEventSchema,
  resolveAiHallucinationReviewSchema,
  type AiHallucinationReview,
  type BetaMetricEvent,
  type BetaReleaseSummary,
} from '@focusly/shared';
import { Router, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import type { TelemetryRepository } from './telemetry.repository.js';

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0;
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

export function computeBetaReleaseSummary(
  events: BetaMetricEvent[],
  reviews: AiHallucinationReview[],
): BetaReleaseSummary {
  const activeLearners = new Set(events.map((e) => e.userId)).size;
  const onboardingStarted = events.filter((e) => e.eventType === 'onboarding_started').length;
  const onboardingCompleted = events.filter((e) => e.eventType === 'onboarding_completed').length;
  const onboardingCompletionRate =
    onboardingStarted > 0
      ? Math.min(1, onboardingCompleted / onboardingStarted)
      : onboardingCompleted > 0
        ? 1
        : 0;

  const diagnosticEvents = events.filter((e) => e.eventType === 'diagnostic_completed');
  const diagnosticCompletionCount = diagnosticEvents.length;
  const reliableDiagnostics = diagnosticEvents.filter((e) => e.diagnosticReliable !== false).length;
  const diagnosticReliabilityRate =
    diagnosticCompletionCount > 0 ? reliableDiagnostics / diagnosticCompletionCount : 1;

  const lessonStarted = events.filter((e) => e.eventType === 'lesson_started').length;
  const lessonCompleted = events.filter((e) => e.eventType === 'lesson_completed').length;
  const lessonCompletionRate =
    lessonStarted > 0 ? Math.min(1, lessonCompleted / lessonStarted) : lessonCompleted > 0 ? 1 : 0;

  const masteryDeltas = events
    .filter((e) => e.eventType === 'mastery_updated' && typeof e.masteryDelta === 'number')
    .map((e) => e.masteryDelta as number);
  const averageMasteryGain =
    masteryDeltas.length > 0
      ? Number((masteryDeltas.reduce((acc, d) => acc + d, 0) / masteryDeltas.length).toFixed(4))
      : 0;

  const aiLatencies = events
    .filter((e) => e.eventType === 'ai_tutor_turn' && typeof e.latencyMs === 'number')
    .map((e) => e.latencyMs as number);
  const aiMedianLatencyMs = Number(computeMedian(aiLatencies).toFixed(2));

  const totalCostUsd = events.reduce((acc, e) => acc + (e.estimatedCostUsd ?? 0), 0);
  const estimatedCostPerLearnerUsd =
    activeLearners > 0 ? Number((totalCostUsd / activeLearners).toFixed(4)) : 0;

  const a11yChecks = events.filter((e) => e.eventType === 'accessibility_check');
  const a11yPassed = a11yChecks.filter((e) => e.accessibilityPassed !== false).length;
  const accessibilityPassRate = a11yChecks.length > 0 ? a11yPassed / a11yChecks.length : 1;

  const openHallucinationFlags = reviews.filter((r) => r.status === 'open').length;
  const totalHallucinationFlags = reviews.length;

  const readyForExpansion =
    activeLearners > 0 &&
    openHallucinationFlags === 0 &&
    accessibilityPassRate >= 0.9 &&
    onboardingCompletionRate >= 0.6;

  return betaReleaseSummarySchema.parse({
    generatedAt: new Date().toISOString(),
    activeLearners,
    onboardingCompletionRate,
    diagnosticCompletionCount,
    diagnosticReliabilityRate,
    lessonCompletionRate,
    averageMasteryGain,
    aiMedianLatencyMs,
    estimatedCostPerLearnerUsd,
    accessibilityPassRate,
    openHallucinationFlags,
    totalHallucinationFlags,
    readyForExpansion,
  });
}

export function createTelemetryRouter(
  repo: TelemetryRepository,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET' | 'NODE_ENV'>,
): Router {
  const router = Router();

  router.post('/events', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const parsed = createBetaMetricEventSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid telemetry event', details: parsed.error.flatten() });
      return;
    }
    const event = await repo.recordEvent(req.auth!.userId, parsed.data);
    res.status(201).json({ event });
  });

  router.post('/ai-reviews', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const parsed = createAiHallucinationReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid hallucination review payload',
        details: parsed.error.flatten(),
      });
      return;
    }
    const review = await repo.createAiReview(req.auth!.userId, parsed.data);
    res.status(201).json({ review });
  });

  router.get(
    '/admin/summary',
    requireAuth(env),
    requireRole('admin'),
    async (_req: AuthenticatedRequest, res: Response) => {
      const [events, reviews] = await Promise.all([repo.listEvents(), repo.listAiReviews()]);
      const summary = computeBetaReleaseSummary(events, reviews);
      res.status(200).json({ summary, reviews });
    },
  );

  router.patch(
    '/admin/ai-reviews/:reviewId',
    requireAuth(env),
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const parsed = resolveAiHallucinationReviewSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid review resolution payload',
          details: parsed.error.flatten(),
        });
        return;
      }
      const reviewId = String(req.params.reviewId);
      const updated = await repo.resolveAiReview(reviewId, req.auth!.userId, parsed.data);
      if (!updated) {
        res.status(404).json({ error: 'Review item not found' });
        return;
      }
      res.status(200).json({ review: updated });
    },
  );

  return router;
}
