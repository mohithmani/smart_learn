import { startLessonSessionSchema, whiteboardSceneSchema } from '@focusly/shared';
import { Router, type NextFunction, type Response } from 'express';
import { z } from 'zod';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import { HttpError } from '../auth/auth.service.js';
import type { LessonSessionService } from './lessonSession.service.js';

const updateProgressSchema = z.object({
  note: z.string().trim().min(1).max(1000).optional(),
  checkpointId: z.string().min(1).optional(),
});

const saveWhiteboardSchema = z.object({
  scene: whiteboardSceneSchema,
  snapshotLabel: z.string().trim().min(1).max(120).optional(),
});

export function createLessonRouter(
  lessonService: LessonSessionService,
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
    '/:id/sessions',
    requireAuth(env),
    validateBody(startLessonSessionSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const session = await lessonService.startOrResume(
          req.auth!.userId,
          String(req.params.id),
          req.body.courseId,
          req.body.concepts,
        );
        res.status(200).json({ session });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.get(
    '/sessions/:sessionId',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const session = await lessonService.getSession(
          req.auth!.userId,
          String(req.params.sessionId),
        );
        res.status(200).json({ session });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.patch(
    '/sessions/:sessionId',
    requireAuth(env),
    validateBody(updateProgressSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const session = await lessonService.updateProgress(
          req.auth!.userId,
          String(req.params.sessionId),
          req.body,
        );
        res.status(200).json({ session });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/sessions/:sessionId/whiteboard',
    requireAuth(env),
    validateBody(saveWhiteboardSchema),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const session = await lessonService.saveWhiteboard(
          req.auth!.userId,
          String(req.params.sessionId),
          req.body.scene,
          req.body.snapshotLabel,
        );
        res.status(200).json({ session });
      } catch (err) {
        handleError(err, res, next);
      }
    },
  );

  router.post(
    '/sessions/:sessionId/complete',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const session = await lessonService.completeSession(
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
