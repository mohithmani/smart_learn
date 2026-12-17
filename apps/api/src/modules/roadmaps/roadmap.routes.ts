import { generateRoadmapSchema, updateRoadmapItemSchema } from '@focusly/shared';
import { Router, type NextFunction, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import { HttpError } from '../auth/auth.service.js';
import type { RoadmapService } from './roadmap.service.js';

export function createRoadmapRouter(
  roadmapService: RoadmapService,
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
    '/generate',
    requireAuth(env),
    validateBody(generateRoadmapSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const roadmap = await roadmapService.generate(req.auth!.userId, req.body);
        res.status(201).json({ roadmap });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.get('/me', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const result = await roadmapService.getMyRoadmaps(req.auth!.userId);
    res.status(200).json(result);
  });

  router.patch(
    '/:id/items/:itemId',
    requireAuth(env),
    validateBody(updateRoadmapItemSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const roadmap = await roadmapService.updateItem(
          req.auth!.userId,
          String(req.params.id),
          String(req.params.itemId),
          req.body,
        );
        res.status(200).json({ roadmap });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  return router;
}
