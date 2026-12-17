import {
  runGuidedCodeSchema,
  startGuidedLearningSchema,
  submitGuidedAssessmentSchema,
  updateGuidedSessionSchema,
} from '@focusly/shared';
import { Router, type NextFunction, type Request, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import { HttpError } from '../auth/auth.service.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import type { GuidedLearningRepository } from './guidedLearning.repository.js';
import type { LearningOrchestratorService } from './learningOrchestrator.service.js';

function asyncHandler(
  fn: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    void fn(req as AuthenticatedRequest, res, next).catch((err: unknown) => {
      if (err instanceof HttpError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      next(err);
    });
  };
}

export function createGuidedLearningRouter(
  orchestrator: LearningOrchestratorService,
  guidedRepo: GuidedLearningRepository,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
): Router {
  const router = Router();

  router.get(
    '/memory',
    requireAuth(env),
    asyncHandler(async (req, res) => {
      const memory = await orchestrator.getLearnerMemory(req.auth!.userId);
      res.status(200).json({ memory });
    }),
  );

  router.get(
    '/courses/:courseId/progress',
    requireAuth(env),
    asyncHandler(async (req, res) => {
      const courseProgress = await orchestrator.getOrInitCourseProgress(
        req.auth!.userId,
        String(req.params.courseId),
      );
      res.status(200).json({ courseProgress });
    }),
  );

  router.post(
    '/start',
    requireAuth(env),
    validateBody(startGuidedLearningSchema),
    asyncHandler(async (req, res) => {
      const result = await orchestrator.startGuidedLearning(req.auth!.userId, req.body);
      res.status(200).json(result);
    }),
  );

  router.get(
    '/sessions/active',
    requireAuth(env),
    asyncHandler(async (req, res) => {
      const courseId =
        typeof req.query.courseId === 'string' && req.query.courseId.trim()
          ? req.query.courseId.trim()
          : undefined;
      const session = await guidedRepo.getLatestSession(req.auth!.userId, courseId);
      res.status(200).json({ session });
    }),
  );

  router.patch(
    '/sessions/:sessionId',
    requireAuth(env),
    validateBody(updateGuidedSessionSchema),
    asyncHandler(async (req, res) => {
      const result = await orchestrator.updateSessionProgress(
        req.auth!.userId,
        String(req.params.sessionId),
        req.body,
      );
      res.status(200).json(result);
    }),
  );

  router.post(
    '/sessions/:sessionId/assessment',
    requireAuth(env),
    asyncHandler(async (req, res) => {
      const threshold =
        typeof req.body?.masteryThresholdPercent === 'number'
          ? req.body.masteryThresholdPercent
          : undefined;
      const assessment = await orchestrator.generateTopicAssessment(
        req.auth!.userId,
        String(req.params.sessionId),
        threshold,
      );
      res.status(201).json({ assessment });
    }),
  );

  router.get(
    '/sessions/:sessionId/assessments',
    requireAuth(env),
    asyncHandler(async (req, res) => {
      const assessments = await guidedRepo.listAssessmentsBySession(
        req.auth!.userId,
        String(req.params.sessionId),
      );
      res.status(200).json({ assessments });
    }),
  );

  router.post(
    '/assessments/:assessmentId/submit',
    requireAuth(env),
    validateBody(submitGuidedAssessmentSchema),
    asyncHandler(async (req, res) => {
      const result = await orchestrator.submitTopicAssessment(
        req.auth!.userId,
        String(req.params.assessmentId),
        req.body,
      );
      res.status(200).json(result);
    }),
  );

  router.get(
    '/sessions/:sessionId/coding-problems',
    requireAuth(env),
    asyncHandler(async (req, res) => {
      const problems = await orchestrator.getCodingProblemsForSession(
        req.auth!.userId,
        String(req.params.sessionId),
      );
      res.status(200).json({ problems });
    }),
  );

  router.post(
    '/sessions/:sessionId/coding-run',
    requireAuth(env),
    validateBody(runGuidedCodeSchema),
    asyncHandler(async (req, res) => {
      const result = await orchestrator.evaluateCodingSubmission(
        req.auth!.userId,
        String(req.params.sessionId),
        req.body,
      );
      res.status(200).json(result);
    }),
  );

  return router;
}
