import {
  appealSubmissionSchema,
  createSubmissionSchema,
  reviewSubmissionSchema,
} from '@focusly/shared';
import { Router, type NextFunction, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import {
  requireAuth,
  requireRole,
  validateBody,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import { HttpError } from '../auth/auth.service.js';
import type { SubmissionRepository } from './submission.repository.js';
import type { SubmissionService } from './submission.service.js';

export function createSubmissionRouter(
  repo: SubmissionRepository,
  service: SubmissionService,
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

  router.get('/projects', requireAuth(env), async (_req: AuthenticatedRequest, res: Response) => {
    const projects = await repo.listProjects();
    res.status(200).json({ projects });
  });

  router.get('/me', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const submissions = await repo.listByUser(req.auth!.userId);
    res.status(200).json({ submissions });
  });

  router.post(
    '/',
    requireAuth(env),
    validateBody(createSubmissionSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const submission = await service.submitWork(req.auth!.userId, req.body);
        res.status(201).json({ submission });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/:id/appeal',
    requireAuth(env),
    validateBody(appealSubmissionSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const submission = await service.appealSubmission(
          req.auth!.userId,
          String(req.params.id),
          req.body.reason,
        );
        res.status(200).json({ submission });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.patch(
    '/:id/review',
    requireAuth(env),
    requireRole('instructor', 'admin'),
    validateBody(reviewSubmissionSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const submission = await service.reviewSubmission(
          req.auth!.userId,
          String(req.params.id),
          req.body,
        );
        res.status(200).json({ submission });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  return router;
}

export function createProgressRouter(
  service: SubmissionService,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
): Router {
  const router = Router();

  router.get('/me', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const progress = await service.getProgressSummary(req.auth!.userId);
    res.status(200).json({ progress });
  });

  return router;
}
