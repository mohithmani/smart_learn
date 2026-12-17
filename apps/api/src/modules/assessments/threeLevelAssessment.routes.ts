import {
  saveThreeLevelAnswersSchema,
  startThreeLevelAssessmentSchema,
  THREE_LEVEL_DIFFICULTIES,
  threeLevelAnswerSchema,
  type ThreeLevelDifficulty,
} from '@focusly/shared';
import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import { HttpError } from '../auth/auth.service.js';
import type { ThreeLevelAssessmentService } from './threeLevelAssessment.service.js';

const completeLevelBodySchema = z.object({
  answers: z.record(z.string(), threeLevelAnswerSchema).optional(),
});

export function createThreeLevelAssessmentRouter(
  service: ThreeLevelAssessmentService,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
): Router {
  const router = Router();

  const handleError = (err: unknown, res: Response, next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    next(err);
  };

  router.post(
    '/start',
    requireAuth(env),
    validateBody(startThreeLevelAssessmentSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const session = await service.startOrResume(req.auth!.userId, req.body);
        res.status(201).json({ session });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.get(
    '/active/:specializationId',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const session = await service.getActiveForSpecialization(
          req.auth!.userId,
          String(req.params.specializationId),
        );
        res.status(200).json({ session });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.get(
    '/knowledge-profile/me',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const profile = await service.getKnowledgeProfile(req.auth!.userId);
        res.status(200).json({ profile });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.patch(
    '/:sessionId/answers',
    requireAuth(env),
    validateBody(saveThreeLevelAnswersSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const session = await service.saveAnswers(
          req.auth!.userId,
          String(req.params.sessionId),
          req.body.level,
          req.body.currentQuestionIndex,
          req.body.answers,
        );
        res.status(200).json({ session });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/:sessionId/levels/:level/complete',
    requireAuth(env),
    validateBody(completeLevelBodySchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const level = String(req.params.level) as ThreeLevelDifficulty;
        if (!THREE_LEVEL_DIFFICULTIES.includes(level)) {
          res.status(400).json({ error: 'Invalid difficulty level' });
          return;
        }
        const session = await service.completeLevel(
          req.auth!.userId,
          String(req.params.sessionId),
          level,
          req.body.answers,
        );
        res.status(200).json({ session });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/:sessionId/continue',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const session = await service.continueToNextLevel(
          req.auth!.userId,
          String(req.params.sessionId),
        );
        res.status(200).json({ session });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  return router;
}
