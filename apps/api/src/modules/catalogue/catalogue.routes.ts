import {
  enrollSpecializationSchema,
  learnerProfileInputSchema,
  type MasteryRecord,
  type RoadmapItem,
  type RoadmapRecord,
  type SpecializationSyllabus,
} from '@focusly/shared';
import { Router, type Request, type Response } from 'express';
import type { ApiEnv } from '../../config/env.js';
import { requireAuth, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import type { LearnerProfileRepository } from '../learner-profiles/learnerProfile.repository.js';
import type { MasteryService } from '../mastery/mastery.service.js';
import type { RoadmapRepository } from '../roadmaps/roadmap.repository.js';
import type { CatalogueRepository } from './catalogue.repository.js';
import { CS_SPECIALIZATION_SYLLABUSES, findCsSyllabusById } from './csSpecializations.data.js';

export interface CatalogueIntegrationDeps {
  profileRepo?: LearnerProfileRepository;
  masteryService?: MasteryService;
  roadmapRepo?: RoadmapRepository;
}

type TopicProgressStatus = 'completed' | 'ongoing' | 'upcoming';

function buildTopicProgressAndRecommendations(
  syllabus: SpecializationSyllabus,
  masteryList: MasteryRecord[],
  roadmap: RoadmapRecord | null,
) {
  const masteryByConcept = new Map(masteryList.map((m) => [m.conceptId, m]));
  const roadmapStatusByConcept = new Map(
    (roadmap?.items ?? []).filter((i) => i.conceptId).map((i) => [i.conceptId!, i.status]),
  );

  const topicStatuses: Record<string, TopicProgressStatus> = {};
  const allTopics = syllabus.levels.flatMap((l) => l.topics);

  for (const topic of allTopics) {
    const score = masteryByConcept.get(topic.conceptId)?.masteryScore ?? 0;
    const rmStatus = roadmapStatusByConcept.get(topic.conceptId);
    if (rmStatus === 'completed' || score >= 75) {
      topicStatuses[topic.id] = 'completed';
    } else if (rmStatus === 'in_progress' || score > 0) {
      topicStatuses[topic.id] = 'ongoing';
    } else {
      topicStatuses[topic.id] = 'upcoming';
    }
  }

  const recommendedNext = allTopics
    .filter((topic) => {
      if (topicStatuses[topic.id] === 'completed') return false;
      return topic.prerequisites.every((prereqId) => topicStatuses[prereqId] === 'completed');
    })
    .slice(0, 3)
    .map((topic) => ({
      topicId: topic.id,
      conceptId: topic.conceptId,
      title: topic.title,
      estimatedHours: topic.estimatedHours,
      reason:
        topicStatuses[topic.id] === 'ongoing'
          ? 'In progress — continue building mastery on this topic.'
          : 'All prerequisites satisfied — recommended next step.',
    }));

  return { topicStatuses, recommendedNext };
}

export function createCatalogueReadRouter(
  repo: CatalogueRepository,
  env: Pick<ApiEnv, 'JWT_ACCESS_SECRET'>,
  integrationDeps: CatalogueIntegrationDeps = {},
): Router {
  const router = Router();

  router.get('/streams', async (_req: Request, res: Response) => {
    const streams = await repo.listStreams();
    res.status(200).json({ streams });
  });

  router.get('/streams/:id/specializations', async (req: Request, res: Response) => {
    const specializations = await repo.listSpecializations(String(req.params.id));
    res.status(200).json({ specializations });
  });

  router.get('/cs-specializations', (_req: Request, res: Response) => {
    const specializations = CS_SPECIALIZATION_SYLLABUSES.map((s) => ({
      specializationId: s.specializationId,
      streamId: s.streamId,
      name: s.name,
      shortDescription: s.shortDescription,
      importantTechnologies: s.importantTechnologies,
      careerOpportunities: s.careerOpportunities,
      totalEstimatedHours: s.totalEstimatedHours,
    }));
    res.status(200).json({ specializations });
  });

  router.get('/specializations/:id/syllabus', (req: Request, res: Response) => {
    const syllabus = findCsSyllabusById(String(req.params.id));
    if (!syllabus) {
      res.status(404).json({ error: 'Specialization syllabus not found' });
      return;
    }
    res.status(200).json({ syllabus });
  });

  router.get(
    '/specializations/:id/progress',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const syllabus = findCsSyllabusById(String(req.params.id));
      if (!syllabus) {
        res.status(404).json({ error: 'Specialization syllabus not found' });
        return;
      }
      const userId = req.auth!.userId;
      const [mastery, roadmaps] = await Promise.all([
        integrationDeps.masteryService
          ? integrationDeps.masteryService.listForLearner(userId)
          : Promise.resolve([]),
        integrationDeps.roadmapRepo
          ? integrationDeps.roadmapRepo.listByUser(userId)
          : Promise.resolve([]),
      ]);
      const roadmap = roadmaps.find((r) => r.courseId === syllabus.specializationId) ?? null;
      const { topicStatuses, recommendedNext } = buildTopicProgressAndRecommendations(
        syllabus,
        mastery,
        roadmap,
      );
      res.status(200).json({ topicStatuses, mastery, roadmap, recommendedNext });
    },
  );

  router.post(
    '/specializations/:id/enroll',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const syllabus = findCsSyllabusById(String(req.params.id));
      if (!syllabus) {
        res.status(404).json({ error: 'Specialization syllabus not found' });
        return;
      }

      const parsed = enrollSpecializationSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid specialization assessment input' });
        return;
      }

      const userId = req.auth!.userId;
      const allTopics = syllabus.levels.flatMap((l) => l.topics);

      // 1. Store selected specialization in learner's profile
      let profile = null;
      if (integrationDeps.profileRepo) {
        const existing = await integrationDeps.profileRepo.findByUserId(userId);
        const profilePayload = learnerProfileInputSchema.parse({
          locale: existing?.locale ?? 'en',
          timezone: existing?.timezone ?? 'UTC',
          preferredLanguage: existing?.preferredLanguage ?? 'en',
          educationLevel: existing?.educationLevel ?? 'undergraduate',
          standaloneMode: false,
          streamId: syllabus.streamId,
          specializationId: syllabus.specializationId,
          careerPathId: existing?.careerPathId ?? null,
          careerPurpose: existing?.careerPurpose || syllabus.careerOpportunities[0] || '',
          weeklyHoursTarget: parsed.data.weeklyHours,
          accessibility: existing?.accessibility ?? {},
          onboardingCompleted: true,
        });
        profile = await integrationDeps.profileRepo.upsertByUserId(userId, profilePayload);
      }

      // 2. Assess existing knowledge for prerequisite & core concepts
      if (integrationDeps.masteryService) {
        for (const topic of allTopics) {
          const level = parsed.data.answers[topic.id];
          if (!level) continue;
          const score = level === 'confident' ? 80 : level === 'basic' ? 45 : 15;
          await integrationDeps.masteryService.recordScoredEvidence(
            userId,
            topic.conceptId,
            topic.title,
            {
              sourceType: 'diagnostic_assessment',
              sourceId: `${syllabus.specializationId}:${topic.id}`,
              summary: `Specialization prerequisite/core self-assessment (${level})`,
              score,
              maxScore: 100,
              recordedAt: new Date().toISOString(),
            },
          );
        }
      }

      const mastery = integrationDeps.masteryService
        ? await integrationDeps.masteryService.listForLearner(userId)
        : [];
      const masteryByConcept = new Map(mastery.map((m) => [m.conceptId, m]));

      // 3. Generate personalized roadmap for this specialization
      let roadmap: RoadmapRecord | null = null;
      if (integrationDeps.roadmapRepo) {
        const prior = (await integrationDeps.roadmapRepo.listByUser(userId)).find(
          (r) => r.courseId === syllabus.specializationId,
        );
        const now = new Date();
        let cumulativeHours = 0;

        const items: RoadmapItem[] = allTopics.map((topic) => {
          const score = masteryByConcept.get(topic.conceptId)?.masteryScore ?? 0;
          const adjustedHours =
            score >= 75
              ? Math.max(1, Math.round(topic.estimatedHours * 0.25))
              : score >= 40
                ? Math.max(2, Math.round(topic.estimatedHours * 0.6))
                : topic.estimatedHours;
          cumulativeHours += adjustedHours;
          const daysOffset = Math.ceil((cumulativeHours / parsed.data.weeklyHours) * 7);
          const status = score >= 75 ? 'completed' : score >= 35 ? 'in_progress' : 'pending';

          return {
            id: `item-${topic.id}`,
            title: topic.title,
            kind: 'concept',
            conceptId: topic.conceptId,
            prerequisiteIds: topic.prerequisites.map((p) => `item-${p}`),
            estimatedHours: adjustedHours,
            dueDate: new Date(now.getTime() + daysOffset * 86400000).toISOString(),
            status,
            rationale:
              score > 0
                ? `Baseline mastery at ${score}%; allocated ${adjustedHours}h.`
                : `Foundational topic; allocated ${adjustedHours}h.`,
          };
        });

        roadmap = await integrationDeps.roadmapRepo.save({
          userId,
          courseId: syllabus.specializationId,
          goal: `Complete ${syllabus.name} specialization`,
          weeklyHours: parsed.data.weeklyHours,
          version: prior ? prior.version + 1 : 1,
          items,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        });
      }

      const { topicStatuses, recommendedNext } = buildTopicProgressAndRecommendations(
        syllabus,
        mastery,
        roadmap,
      );

      res.status(200).json({
        profile,
        syllabus,
        mastery,
        roadmap,
        topicStatuses,
        recommendedNext,
      });
    },
  );

  router.delete(
    '/specializations/:id/enroll',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const specId = String(req.params.id);
      const userId = req.auth!.userId;
      if (integrationDeps.profileRepo) {
        const existingProfile = await integrationDeps.profileRepo.findByUserId(userId);
        if (existingProfile && existingProfile.specializationId === specId) {
          await integrationDeps.profileRepo.upsertByUserId(userId, {
            locale: existingProfile.locale,
            timezone: existingProfile.timezone,
            preferredLanguage: existingProfile.preferredLanguage,
            educationLevel: existingProfile.educationLevel,
            standaloneMode: existingProfile.standaloneMode,
            streamId: existingProfile.streamId,
            specializationId: null,
            careerPathId: existingProfile.careerPathId,
            careerPurpose: existingProfile.careerPurpose,
            weeklyHoursTarget: existingProfile.weeklyHoursTarget,
            accessibility: existingProfile.accessibility,
            onboardingCompleted: existingProfile.onboardingCompleted,
          });
        }
      }
      res.status(200).json({ cancelled: true, specializationId: specId });
    },
  );

  router.post(
    '/specializations/:id/topics/:topicId/complete',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const syllabus = findCsSyllabusById(String(req.params.id));
      if (!syllabus) {
        res.status(404).json({ error: 'Specialization syllabus not found' });
        return;
      }
      const topicId = String(req.params.topicId);
      const topic = syllabus.levels.flatMap((l) => l.topics).find((t) => t.id === topicId);
      if (!topic) {
        res.status(404).json({ error: 'Syllabus topic not found' });
        return;
      }

      const userId = req.auth!.userId;
      if (integrationDeps.masteryService) {
        await integrationDeps.masteryService.recordScoredEvidence(
          userId,
          topic.conceptId,
          topic.title,
          {
            sourceType: 'practice',
            sourceId: `${syllabus.specializationId}:${topic.id}:complete`,
            summary: `Completed specialization syllabus topic: ${topic.title}`,
            score: 90,
            maxScore: 100,
            recordedAt: new Date().toISOString(),
          },
        );
      }

      let roadmap: RoadmapRecord | null = null;
      if (integrationDeps.roadmapRepo) {
        const prior = (await integrationDeps.roadmapRepo.listByUser(userId)).find(
          (r) => r.courseId === syllabus.specializationId,
        );
        if (prior) {
          roadmap = await integrationDeps.roadmapRepo.update({
            ...prior,
            items: prior.items.map((item) =>
              item.conceptId === topic.conceptId ? { ...item, status: 'completed' } : item,
            ),
          });
        }
      }

      const mastery = integrationDeps.masteryService
        ? await integrationDeps.masteryService.listForLearner(userId)
        : [];
      const { topicStatuses, recommendedNext } = buildTopicProgressAndRecommendations(
        syllabus,
        mastery,
        roadmap,
      );

      res.status(200).json({ topicStatuses, mastery, roadmap, recommendedNext });
    },
  );

  router.get('/specializations/:id/careers', async (req: Request, res: Response) => {
    const careers = await repo.listCareers(String(req.params.id));
    res.status(200).json({ careers });
  });

  router.get('/courses', async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const streamId = typeof req.query.streamId === 'string' ? req.query.streamId : undefined;
    const standalone = req.query.standalone === 'true' ? true : undefined;
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty : undefined;

    const courses = await repo.listCourses({
      q,
      streamId,
      standalone,
      difficulty,
      includeUnpublished: false,
    });
    res.status(200).json({ courses });
  });

  router.get('/courses/:id', async (req: Request, res: Response) => {
    const course = await repo.findCourseById(String(req.params.id));
    if (!course || course.publishingState !== 'published') {
      res.status(404).json({ error: 'Course not found' });
      return;
    }
    res.status(200).json({ course });
  });

  router.post(
    '/courses/:id/enrol',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const course = await repo.findCourseById(String(req.params.id));
      if (!course || course.publishingState !== 'published') {
        res.status(404).json({ error: 'Course not found' });
        return;
      }
      const enrolment = await repo.enrol(req.auth!.userId, course.id);
      res.status(201).json({ enrolment });
    },
  );

  router.delete(
    '/courses/:id/enrol',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const courseId = String(req.params.id);
      const removed = await repo.unenrol(req.auth!.userId, courseId);
      res.status(200).json({ cancelled: removed, courseId });
    },
  );

  router.get(
    '/enrolments/me',
    requireAuth(env),
    async (req: AuthenticatedRequest, res: Response) => {
      const enrolments = await repo.listEnrolments(req.auth!.userId);
      res.status(200).json({ enrolments });
    },
  );

  return router;
}
