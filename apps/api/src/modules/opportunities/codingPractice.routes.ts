import {
  codingChallengeProgressActionSchema,
  codingConceptTodoSchema,
  codingPracticeRecommendRequestSchema,
} from '@focusly/shared';
import { Router, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import type { CodingPracticeService } from './codingPractice.service.js';

export function createCodingPracticeRouter(
  service: CodingPracticeService,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
): Router {
  const router = Router();

  router.post(
    '/recommend',
    requireAuth(env),
    validateBody(codingPracticeRecommendRequestSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const result = await service.recommend(req.auth!.userId, req.body);
      res.status(200).json(result);
    },
  );

  router.get('/state', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const state = await service.getState(req.auth!.userId);
    res.status(200).json({ state });
  });

  router.post(
    '/interact',
    requireAuth(env),
    validateBody(codingChallengeProgressActionSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const state = await service.recordAction(req.auth!.userId, req.body);
      res.status(200).json({ state });
    },
  );

  router.post(
    '/todo',
    requireAuth(env),
    validateBody(codingConceptTodoSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const task = await service.addConceptToTodo(req.auth!.userId, req.body);
      res.status(201).json({ task });
    },
  );

  return router;
}
