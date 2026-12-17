import { API_PREFIX } from '@focusly/shared';
import { Router, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import type { AuthRepository } from '../auth/auth.repository.js';
import { REFRESH_COOKIE_NAME } from '../auth/auth.routes.js';
import type { LearnerProfileRepository } from '../learner-profiles/learnerProfile.repository.js';
import type { MasteryRepository } from '../mastery/mastery.repository.js';
import type { RoadmapRepository } from '../roadmaps/roadmap.repository.js';
import type { SubmissionRepository } from '../submissions/submission.repository.js';

export interface PrivacyDependencies {
  authRepo: AuthRepository;
  profileRepo: LearnerProfileRepository;
  masteryRepo: MasteryRepository;
  roadmapRepo: RoadmapRepository;
  submissionRepo: SubmissionRepository;
}

export function createPrivacyRouter(
  deps: PrivacyDependencies,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET' | 'NODE_ENV'>,
): Router {
  const router = Router();

  router.get('/export', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.auth!.userId;
    const [user, profile, mastery, roadmaps, submissions] = await Promise.all([
      deps.authRepo.findById(userId),
      deps.profileRepo.findByUserId(userId),
      deps.masteryRepo.listByLearner(userId),
      deps.roadmapRepo.listByUser(userId),
      deps.submissionRepo.listByUser(userId),
    ]);

    res.status(200).json({
      exportedAt: new Date().toISOString(),
      account: user
        ? {
            id: user.id,
            email: user.email,
            displayName: user.displayName,
            roles: user.roles,
            emailVerified: user.emailVerified,
            locale: user.locale,
          }
        : null,
      profile,
      mastery,
      roadmaps,
      submissions,
    });
  });

  router.delete('/account', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.auth!.userId;
    const deleted = await deps.authRepo.deleteById(userId);
    if (!deleted) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }

    const isSecure = env.NODE_ENV === 'production' || env.NODE_ENV === 'staging';
    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: `${API_PREFIX}/auth`,
    });

    res.status(200).json({
      deleted: true,
      deletedAt: new Date().toISOString(),
    });
  });

  return router;
}
