import { reassessmentRequestSchema } from '@focusly/shared';
import { Router, type NextFunction, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import { HttpError } from '../auth/auth.service.js';
import type { MasteryService } from './mastery.service.js';

export function createMasteryRouter(
  masteryService: MasteryService,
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

  router.get('/me/mastery', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const records = await masteryService.listForLearner(req.auth!.userId);
    res.status(200).json({ mastery: records });
  });

  router.post(
    '/me/mastery/:conceptId/reassess-request',
    requireAuth(env),
    validateBody(reassessmentRequestSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const record = await masteryService.requestReassessment(
          req.auth!.userId,
          String(req.params.conceptId),
          req.body.reason,
        );
        res.status(200).json({ mastery: record });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  return router;
}
