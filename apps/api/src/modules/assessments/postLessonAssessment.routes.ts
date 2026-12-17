import { submitPostLessonAssessmentSchema } from '@focusly/shared';
import { Router, type NextFunction, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import { HttpError } from '../auth/auth.service.js';
import type { PostLessonAssessmentService } from './postLessonAssessment.service.js';

export function createPostLessonAssessmentRouter(
  service: PostLessonAssessmentService,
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
    '/from-session/:sessionId',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const assessment = await service.generateForCompletedLesson(
          req.auth!.userId,
          String(req.params.sessionId),
        );
        res.status(201).json({ assessment });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/:assessmentId/submit',
    requireAuth(env),
    validateBody(submitPostLessonAssessmentSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const assessment = await service.submitAndEvaluate(
          req.auth!.userId,
          String(req.params.assessmentId),
          req.body,
        );
        res.status(200).json({ assessment });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.get(
    '/history/me',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const dashboard = await service.getDashboardSummary(req.auth!.userId);
        res.status(200).json({ dashboard });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  return router;
}
