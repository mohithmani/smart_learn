import {
  aiRouterConfigUpdateSchema,
  aiRouterRequestSchema,
  tutorMessageInputSchema,
} from '@focusly/shared';
import { Router, type NextFunction, type Response } from 'express';
import type { AIProviderAdapter } from '../../adapters/ai.adapter.js';
import type { ApiEnv } from '../../config/env.js';
import {
  requireAuth,
  requireRole,
  validateBody,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import { HttpError } from '../auth/auth.service.js';
import type { AiGatewayService } from './aiGateway.service.js';
import type { AiRouterService } from './aiRouter.service.js';
import { listPromptVersions } from './promptRegistry.js';

export function createTutorRouter(
  aiGateway: AiGatewayService,
  primaryAdapter: AIProviderAdapter,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
  aiRouter?: AiRouterService,
): Router {
  const router = Router();

  const handleError = (err: unknown, res: Response, next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    next(err);
  };

  router.get('/status', requireAuth(env), (req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({
      primaryProvider: {
        id: primaryAdapter.id,
        model: primaryAdapter.model,
        configured: primaryAdapter.isConfigured(),
      },
      promptVersions: listPromptVersions(),
      remainingBudget: aiGateway.getRemainingBudget(req.auth!.userId),
    });
  });

  router.post(
    '/messages',
    requireAuth(env),
    validateBody(tutorMessageInputSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const result = await aiGateway.handleTutorMessage(req.auth!.userId, req.body);
        res.status(200).json(result);
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  if (aiRouter) {
    router.post(
      '/route',
      requireAuth(env),
      validateBody(aiRouterRequestSchema),
      async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        try {
          const result = await aiRouter.routeRequest(req.body, req.auth!.userId);
          res.status(200).json(result);
        } catch (err) {
          handleError(err, res, next);
        }
      },
    );

    router.get(
      '/router/metrics',
      requireAuth(env),
      requireRole('admin'),
      (_req: AuthenticatedRequest, res: Response) => {
        res.status(200).json({
          metrics: aiRouter.getMetrics(),
          config: aiRouter.getConfig(),
        });
      },
    );

    router.put(
      '/router/config',
      requireAuth(env),
      requireRole('admin'),
      validateBody(aiRouterConfigUpdateSchema),
      (req: AuthenticatedRequest, res: Response) => {
        const config = aiRouter.updateConfig(req.body);
        res.status(200).json({ config });
      },
    );
  }

  return router;
}
