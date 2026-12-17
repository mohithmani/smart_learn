import { createQuestionSchema, startDiagnosticSchema, submitAttemptSchema } from '@focusly/shared';
import { Router, type NextFunction, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import {
  requireAuth,
  requireRole,
  validateBody,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import { HttpError } from '../auth/auth.service.js';
import type { AssessmentRepository } from './assessment.repository.js';
import { AssessmentService } from './assessment.service.js';
import type { MasteryService } from '../mastery/mastery.service.js';

export function createAssessmentRouter(
  repo: AssessmentRepository,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
  masteryService?: MasteryService,
): Router {
  const router = Router();
  const service = new AssessmentService(repo, masteryService);

  const handleError = (err: unknown, res: Response, next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    next(err);
  };

  router.post(
    '/diagnostic',
    requireAuth(env),
    validateBody(startDiagnosticSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const assessment = await service.startDiagnostic(req.auth!.userId, req.body.courseId);
        res.status(201).json({ assessment });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.get('/attempts/me', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const attempts = await repo.listAttemptsByUser(req.auth!.userId);
    res.status(200).json({ attempts });
  });

  router.post(
    '/questions',
    requireAuth(env),
    requireRole('instructor', 'admin'),
    validateBody(createQuestionSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const question = await repo.createQuestion(req.body);
      res.status(201).json({ question });
    },
  );

  router.get(
    '/:id',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const assessment = await service.getAssessment(req.auth!.userId, String(req.params.id));
        res.status(200).json({ assessment });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/:id/attempts',
    requireAuth(env),
    validateBody(submitAttemptSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const attempt = await service.submitAttempt(
          req.auth!.userId,
          String(req.params.id),
          req.body,
        );
        res.status(201).json({ attempt });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  return router;
}
