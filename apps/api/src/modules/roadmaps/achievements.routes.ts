import {
  DAILY_CODING_PLATFORMS,
  EVENT_COMPETITION_PLATFORMS,
  HACKATHON_PLATFORMS,
  INTERNSHIP_PLATFORMS,
  connectCodingPlatformSchema,
  connectEventPlatformSchema,
  connectHackathonPlatformSchema,
  connectInternshipPlatformSchema,
  createEventOrCompetitionSchema,
  createHackathonParticipationSchema,
  createInternshipRecordSchema,
  updateDailyCodingRoutineSchema,
  type DailyCodingPlatform,
  type EventCompetitionPlatform,
  type HackathonPlatform,
  type InternshipPlatform,
} from '@focusly/shared';
import { Router, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import type { RoutineAndAchievementsRepository } from './routineAndAchievements.repository.js';

export function createAchievementsAndRoutineRouter(
  repo: RoutineAndAchievementsRepository,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
): Router {
  const router = Router();

  router.get(
    '/daily-coding',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const routine = await repo.getDailyCodingRoutine(req.auth!.userId);
      res.status(200).json({ routine });
    },
  );

  router.put(
    '/daily-coding',
    requireAuth(env),
    validateBody(updateDailyCodingRoutineSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const routine = await repo.updateDailyCodingRoutine(req.auth!.userId, req.body);
      res.status(200).json({ routine });
    },
  );

  router.post(
    '/daily-coding/platforms/connect',
    requireAuth(env),
    validateBody(connectCodingPlatformSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const routine = await repo.connectCodingPlatform(req.auth!.userId, req.body);
      res.status(200).json({ routine });
    },
  );

  router.post(
    '/daily-coding/platforms/:platform/sync',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const platform = String(req.params.platform) as DailyCodingPlatform;
      if (!DAILY_CODING_PLATFORMS.includes(platform)) {
        res.status(400).json({ error: 'Unsupported coding platform' });
        return;
      }
      try {
        const routine = await repo.syncCodingPlatform(req.auth!.userId, platform);
        res.status(200).json({ routine });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Unable to sync platform',
        });
      }
    },
  );

  router.get('/', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const state = await repo.getAchievements(req.auth!.userId);
    res.status(200).json({ state });
  });

  router.post(
    '/platforms/connect',
    requireAuth(env),
    validateBody(connectHackathonPlatformSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const state = await repo.connectPlatform(req.auth!.userId, req.body);
      res.status(200).json({ state });
    },
  );

  router.post(
    '/platforms/:platform/sync',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const platform = String(req.params.platform) as HackathonPlatform;
      if (!HACKATHON_PLATFORMS.includes(platform)) {
        res.status(400).json({ error: 'Unsupported hackathon platform' });
        return;
      }
      try {
        const state = await repo.syncPlatform(req.auth!.userId, platform);
        res.status(200).json({ state });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Unable to sync platform',
        });
      }
    },
  );

  router.post(
    '/event-platforms/connect',
    requireAuth(env),
    validateBody(connectEventPlatformSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const state = await repo.connectEventPlatform(req.auth!.userId, req.body);
      res.status(200).json({ state });
    },
  );

  router.post(
    '/event-platforms/:platform/sync',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const platform = String(req.params.platform) as EventCompetitionPlatform;
      if (!EVENT_COMPETITION_PLATFORMS.includes(platform)) {
        res.status(400).json({ error: 'Unsupported event platform' });
        return;
      }
      try {
        const state = await repo.syncEventPlatform(req.auth!.userId, platform);
        res.status(200).json({ state });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Unable to sync platform',
        });
      }
    },
  );

  router.post(
    '/internship-platforms/connect',
    requireAuth(env),
    validateBody(connectInternshipPlatformSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const state = await repo.connectInternshipPlatform(req.auth!.userId, req.body);
      res.status(200).json({ state });
    },
  );

  router.post(
    '/internship-platforms/:platform/sync',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const platform = String(req.params.platform) as InternshipPlatform;
      if (!INTERNSHIP_PLATFORMS.includes(platform)) {
        res.status(400).json({ error: 'Unsupported internship platform' });
        return;
      }
      try {
        const state = await repo.syncInternshipPlatform(req.auth!.userId, platform);
        res.status(200).json({ state });
      } catch (err) {
        res.status(400).json({
          error: err instanceof Error ? err.message : 'Unable to sync platform',
        });
      }
    },
  );

  router.post(
    '/hackathons',
    requireAuth(env),
    validateBody(createHackathonParticipationSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const state = await repo.addHackathon(req.auth!.userId, req.body);
      res.status(201).json({ state });
    },
  );

  router.post(
    '/events',
    requireAuth(env),
    validateBody(createEventOrCompetitionSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const state = await repo.addEventOrCompetition(req.auth!.userId, req.body);
      res.status(201).json({ state });
    },
  );

  router.post(
    '/internships',
    requireAuth(env),
    validateBody(createInternshipRecordSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const state = await repo.addInternship(req.auth!.userId, req.body);
      res.status(201).json({ state });
    },
  );

  return router;
}
