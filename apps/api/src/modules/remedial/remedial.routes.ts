import {
  submitRemedialReassessmentSchema,
  teachRemedialInputSchema,
  updateWorkingPreferenceSchema,
} from '@focusly/shared';
import { Router, type NextFunction, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import { HttpError } from '../auth/auth.service.js';
import type { RemedialService } from './remedial.service.js';
import { buildVisualSceneInstruction } from './visualSceneBuilder.js';

export function createRemedialRouter(
  service: RemedialService,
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

  router.get('/scenes/:topic', requireAuth(env), (req: AuthenticatedRequest, res: Response) => {
    const scene = buildVisualSceneInstruction(String(req.params.topic));
    res.status(200).json({ scene });
  });

  router.get('/todos/me', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const data = await service.getTodosAndProfile(req.auth!.userId);
    res.status(200).json(data);
  });

  router.patch(
    '/profile/preferences',
    requireAuth(env),
    validateBody(updateWorkingPreferenceSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const profile = await service.updateWorkingPreference(
        req.auth!.userId,
        req.body.workingLearningPreference,
      );
      res.status(200).json({ profile });
    },
  );

  router.post(
    '/todos/:taskId/teach',
    requireAuth(env),
    validateBody(teachRemedialInputSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const result = await service.startOrContinueTeaching(
          req.auth!.userId,
          String(req.params.taskId),
          req.body.studentResponse,
        );
        res.status(200).json(result);
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/todos/:taskId/reassess/start',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const result = await service.generateReassessment(
          req.auth!.userId,
          String(req.params.taskId),
        );
        res.status(200).json(result);
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/todos/:taskId/reassess/submit',
    requireAuth(env),
    validateBody(submitRemedialReassessmentSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const result = await service.submitReassessment(
          req.auth!.userId,
          String(req.params.taskId),
          req.body,
        );
        res.status(200).json(result);
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  return router;
}
