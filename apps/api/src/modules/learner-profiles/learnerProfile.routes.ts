import {
  DEFAULT_RESUME_DATA,
  learnerProfileInputSchema,
  resumeDataSchema,
  resumeUpdateInputSchema,
  type AutoSyncedResumeData,
  type LearnerProfile,
  type ResumeCourseRecord,
  type ResumeProfilePayload,
} from '@focusly/shared';
import { Router, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, validateBody, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import type { AuthRepository } from '../auth/auth.repository.js';
import type { CatalogueRepository } from '../catalogue/catalogue.repository.js';
import { findCsSyllabusById } from '../catalogue/csSpecializations.data.js';
import type { MasteryRepository } from '../mastery/mastery.repository.js';
import type { RoadmapRepository } from '../roadmaps/roadmap.repository.js';
import type { RoutineAndAchievementsRepository } from '../roadmaps/routineAndAchievements.repository.js';
import type { LearnerProfileRepository } from './learnerProfile.repository.js';

export interface ResumeProfileDeps {
  authRepo?: AuthRepository;
  catalogueRepo?: CatalogueRepository;
  masteryRepo?: MasteryRepository;
  roadmapRepo?: RoadmapRepository;
  routineAndAchievementsRepo?: RoutineAndAchievementsRepository;
}

async function buildResumeProfilePayload(
  userId: string,
  authEmail: string,
  profile: LearnerProfile | null,
  deps: ResumeProfileDeps,
): Promise<ResumeProfilePayload> {
  const [userRecord, masteryList, roadmaps, enrolments, achievements] = await Promise.all([
    deps.authRepo ? deps.authRepo.findById(userId) : Promise.resolve(null),
    deps.masteryRepo ? deps.masteryRepo.listByLearner(userId) : Promise.resolve([]),
    deps.roadmapRepo ? deps.roadmapRepo.listByUser(userId) : Promise.resolve([]),
    deps.catalogueRepo ? deps.catalogueRepo.listEnrolments(userId) : Promise.resolve([]),
    deps.routineAndAchievementsRepo
      ? deps.routineAndAchievementsRepo.getAchievements(userId)
      : Promise.resolve(null),
  ]);

  let streamName: string | null = null;
  let specializationName: string | null = null;
  let careerPathTitle: string | null = null;

  if (profile?.streamId && deps.catalogueRepo) {
    const streams = await deps.catalogueRepo.listStreams();
    streamName = streams.find((s) => s.id === profile.streamId)?.name ?? null;
  }

  const csSpec = profile?.specializationId ? findCsSyllabusById(profile.specializationId) : null;
  if (csSpec) {
    specializationName = csSpec.name;
    if (!streamName && profile?.streamId === 'stream-computer-science') {
      streamName = 'Computer Science';
    }
  } else if (profile?.streamId && profile?.specializationId && deps.catalogueRepo) {
    const specs = await deps.catalogueRepo.listSpecializations(profile.streamId);
    specializationName = specs.find((sp) => sp.id === profile.specializationId)?.name ?? null;
  }

  if (profile?.specializationId && profile?.careerPathId && deps.catalogueRepo) {
    const careers = await deps.catalogueRepo.listCareers(profile.specializationId);
    careerPathTitle = careers.find((c) => c.id === profile.careerPathId)?.title ?? null;
  }

  const courses: ResumeCourseRecord[] = [];
  const autoSkillSet = new Set<string>();

  if (csSpec) {
    const allTopics = csSpec.levels.flatMap((l) => l.topics);
    const masteryByConcept = new Map(masteryList.map((m) => [m.conceptId, m]));
    const activeRoadmap =
      roadmaps.find((r) => r.courseId === csSpec.specializationId) ?? roadmaps[0] ?? null;
    const rmStatusByConcept = new Map(
      (activeRoadmap?.items ?? []).filter((i) => i.conceptId).map((i) => [i.conceptId!, i.status]),
    );

    const completedTopics = allTopics.filter((t) => {
      const score = masteryByConcept.get(t.conceptId)?.masteryScore ?? 0;
      const rmStatus = rmStatusByConcept.get(t.conceptId);
      return rmStatus === 'completed' || score >= 75;
    }).length;
    const totalTopics = allTopics.length;
    const progressPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

    courses.push({
      id: csSpec.specializationId,
      title: csSpec.name,
      status: totalTopics > 0 && completedTopics >= totalTopics ? 'completed' : 'in_progress',
      completedTopics,
      totalTopics,
      progressPercent,
    });

    for (const tech of csSpec.importantTechnologies) {
      autoSkillSet.add(tech);
    }
  }

  if (deps.catalogueRepo && enrolments.length > 0) {
    for (const enrol of enrolments) {
      const course = await deps.catalogueRepo.findCourseById(enrol.courseId);
      if (!course) continue;
      const totalLessons = course.modules.reduce((sum, m) => sum + m.lessons.length, 0);
      const courseRoadmap = roadmaps.find((r) => r.courseId === course.id);
      const rmCompleted = courseRoadmap?.items.filter((i) => i.status === 'completed').length ?? 0;
      const rmTotal = courseRoadmap?.items.length ?? 0;
      const progressPercent =
        enrol.status === 'completed'
          ? 100
          : rmTotal > 0
            ? Math.min(99, Math.round((rmCompleted / rmTotal) * 100))
            : 0;
      const completedCount = enrol.status === 'completed' ? totalLessons : rmCompleted;
      courses.push({
        id: course.id,
        title: course.title,
        status: enrol.status === 'completed' ? 'completed' : 'in_progress',
        completedTopics: completedCount,
        totalTopics: totalLessons,
        progressPercent,
      });
      for (const skill of course.skills) {
        autoSkillSet.add(skill);
      }
    }
  }

  const masteredConcepts = masteryList
    .filter((m) => m.masteryScore >= 75)
    .map((m) => m.conceptName);

  const learningProgressPercent =
    courses.length > 0
      ? Math.round(courses.reduce((sum, c) => sum + c.progressPercent, 0) / courses.length)
      : 0;

  const auto: AutoSyncedResumeData = {
    fullName: userRecord?.displayName ?? 'Learner',
    email: userRecord?.email ?? authEmail,
    educationLevel: profile?.educationLevel ?? 'undergraduate',
    standaloneMode: profile?.standaloneMode ?? false,
    streamId: profile?.streamId ?? null,
    streamName,
    specializationId: profile?.specializationId ?? null,
    specializationName,
    careerPathId: profile?.careerPathId ?? null,
    careerPathTitle,
    careerPurpose: profile?.careerPurpose ?? '',
    weeklyHoursTarget: profile?.weeklyHoursTarget ?? 5,
    courses,
    autoSkills: Array.from(autoSkillSet),
    masteredConcepts,
    learningProgressPercent,
    achievementsCount: achievements
      ? achievements.hackathons.length + achievements.eventsAndCompetitions.length
      : 0,
    internshipsCount: achievements ? achievements.internships.length : 0,
  };

  const manual = resumeDataSchema.parse(profile?.resume ?? DEFAULT_RESUME_DATA);

  return {
    auto,
    manual,
    profile,
  };
}

export function createLearnerProfileRouter(
  repo: LearnerProfileRepository,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
  resumeDeps: ResumeProfileDeps = {},
): Router {
  const router = Router();

  router.get('/me/profile', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const profile = await repo.findByUserId(req.auth!.userId);
    if (!profile) {
      res.status(404).json({ error: 'Learner profile not found' });
      return;
    }
    res.status(200).json({ profile });
  });

  router.put(
    '/me/profile',
    requireAuth(env),
    validateBody(learnerProfileInputSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      const profile = await repo.upsertByUserId(req.auth!.userId, req.body);
      res.status(200).json({ profile });
    },
  );

  router.get('/me/resume', requireAuth(env), async (req: AuthenticatedRequest, res: Response) => {
    const profile = await repo.findByUserId(req.auth!.userId);
    const payload = await buildResumeProfilePayload(
      req.auth!.userId,
      req.auth!.email,
      profile,
      resumeDeps,
    );
    res.status(200).json(payload);
  });

  router.patch(
    '/me/resume',
    requireAuth(env),
    validateBody(resumeUpdateInputSchema),
    async (req: AuthenticatedRequest, res: Response) => {
      if (!repo.updateResumeByUserId) {
        res.status(501).json({ error: 'Resume update not supported by profile repository' });
        return;
      }
      const updated = await repo.updateResumeByUserId(req.auth!.userId, req.body);
      const payload = await buildResumeProfilePayload(
        req.auth!.userId,
        req.auth!.email,
        updated,
        resumeDeps,
      );
      res.status(200).json(payload);
    },
  );

  return router;
}
