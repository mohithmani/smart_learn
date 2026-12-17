import {
  careerPathInputSchema,
  courseInputSchema,
  courseUpdateSchema,
  specializationInputSchema,
  streamInputSchema,
} from '@focusly/shared';
import { Router, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import {
  requireAuth,
  requireRole,
  validateBody,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import type { CatalogueRepository } from '../catalogue/catalogue.repository.js';

export function createAdminRouter(
  repo: CatalogueRepository,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
): Router {
  const router = Router();

  router.use(requireAuth(env), requireRole('admin'));

  router.get('/catalog/courses', async (_req: AuthenticatedRequest, res: Response) => {
    const courses = await repo.listCourses({ includeUnpublished: true });
    res.status(200).json({ courses });
  });

  router.post(
    '/catalog/courses',
    validateBody(courseInputSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const course = await repo.createCourse(req.body);
      await repo.recordAudit(req.auth!.userId, 'CREATE_COURSE', 'course', course.id, {
        title: course.title,
        publishingState: course.publishingState,
      });
      res.status(201).json({ course });
    },
  );

  router.patch(
    '/catalog/courses/:id',
    validateBody(courseUpdateSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const updated = await repo.updateCourse(String(req.params.id), req.body);
      if (!updated) {
        res.status(404).json({ error: 'Course not found' });
        return;
      }
      await repo.recordAudit(req.auth!.userId, 'UPDATE_COURSE', 'course', updated.id, {
        publishingState: updated.publishingState,
      });
      res.status(200).json({ course: updated });
    },
  );

  router.post(
    '/catalog/streams',
    validateBody(streamInputSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const stream = await repo.createStream(req.body);
      await repo.recordAudit(req.auth!.userId, 'CREATE_STREAM', 'stream', stream.id, {
        name: stream.name,
      });
      res.status(201).json({ stream });
    },
  );

  router.post(
    '/catalog/specializations',
    validateBody(specializationInputSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const specialization = await repo.createSpecialization(req.body);
      await repo.recordAudit(
        req.auth!.userId,
        'CREATE_SPECIALIZATION',
        'specialization',
        specialization.id,
      );
      res.status(201).json({ specialization });
    },
  );

  router.post(
    '/catalog/careers',
    validateBody(careerPathInputSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const career = await repo.createCareer(req.body);
      await repo.recordAudit(req.auth!.userId, 'CREATE_CAREER', 'career', career.id);
      res.status(201).json({ career });
    },
  );

  router.get('/audit', async (_req: AuthenticatedRequest, res: Response) => {
    const logs = await repo.listAudits();
    res.status(200).json({ logs });
  });

  return router;
}
