import type {
  GenerateRoadmapInput,
  RoadmapItem,
  RoadmapRecord,
  UpdateRoadmapItemInput,
} from '@focusly/shared';
import { HttpError } from '../auth/auth.service.js';
import type { CatalogueRepository } from '../catalogue/catalogue.repository.js';
import { findCsSyllabusById } from '../catalogue/csSpecializations.data.js';
import type { MasteryRepository } from '../mastery/mastery.repository.js';
import type { RoadmapRepository } from './roadmap.repository.js';

function addDays(base: Date, days: number): string {
  const next = new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
  return next.toISOString();
}

export class RoadmapService {
  constructor(
    private readonly roadmapRepo: RoadmapRepository,
    private readonly catalogueRepo: CatalogueRepository,
    private readonly masteryRepo: MasteryRepository,
  ) {}

  async generate(userId: string, input: GenerateRoadmapInput): Promise<RoadmapRecord> {
    const selectedIds = Array.from(
      new Set(
        input.courseIds && input.courseIds.length > 0
          ? input.courseIds
          : input.courseId
            ? [input.courseId]
            : [],
      ),
    );
    if (selectedIds.length === 0) {
      throw new HttpError(400, 'Select at least one enrolled course.');
    }

    if (input.dailyHours !== undefined && input.dailyHours < selectedIds.length * 3) {
      throw new HttpError(
        400,
        `Daily learning hours (${input.dailyHours} hrs) are not sufficient for ${selectedIds.length} selected course(s). Minimum 3 hours per course (${selectedIds.length * 3} hrs) is required.`,
      );
    }

    const resolvedCourses: Array<{
      id: string;
      title: string;
      concepts: Array<{ id: string; name: string; estimatedHours?: number }>;
    }> = [];

    for (const id of selectedIds) {
      const course = await this.catalogueRepo.findCourseById(id);
      if (course && course.publishingState === 'published') {
        resolvedCourses.push({ id: course.id, title: course.title, concepts: course.concepts });
        continue;
      }
      const spec = findCsSyllabusById(id);
      if (spec) {
        const specConcepts = spec.levels.flatMap((lvl) =>
          lvl.topics.slice(0, 2).map((t) => ({
            id: t.conceptId,
            name: t.title,
            estimatedHours: Math.min(6, Math.max(2, t.estimatedHours)),
          })),
        );
        resolvedCourses.push({
          id: spec.specializationId,
          title: spec.name,
          concepts: specConcepts,
        });
        continue;
      }
      throw new HttpError(404, `Course or specialization "${id}" not found`);
    }

    const primaryCourseId = resolvedCourses.map((c) => c.id).join('+');
    const combinedTitle = resolvedCourses.map((c) => c.title).join(' & ');
    const effectiveDailyHours =
      input.dailyHours ?? (input.weeklyHours ? Math.max(3, Math.round(input.weeklyHours / 7)) : 3);
    const effectiveWeeklyHours = input.weeklyHours ?? Math.round(effectiveDailyHours * 7);
    const effectiveGoal =
      input.goal?.trim() || `Daily routine for ${combinedTitle} (${effectiveDailyHours} hrs/day)`;

    const masteryList = await this.masteryRepo.listByLearner(userId);
    const masteryByConcept = new Map(masteryList.map((m) => [m.conceptId, m]));

    const existingRoadmaps = await this.roadmapRepo.listByUser(userId);
    const priorForCourse = existingRoadmaps.find((r) => r.courseId === primaryCourseId);
    const nextVersion = priorForCourse ? priorForCourse.version + 1 : 1;

    // Preserve completed item statuses from prior roadmap version
    const priorCompletedIds = new Set(
      (priorForCourse?.items ?? []).filter((i) => i.status === 'completed').map((i) => i.id),
    );

    const items: RoadmapItem[] = [];
    let cumulativeHours = 0;
    const now = new Date();
    let prevItemId: string | null = null;
    const calcDaysOffset = (hours: number) =>
      input.dailyHours !== undefined
        ? Math.max(1, Math.ceil(hours / effectiveDailyHours))
        : Math.ceil((hours / effectiveWeeklyHours) * 7);

    for (const course of resolvedCourses) {
      for (const concept of course.concepts) {
        const itemId = `item-${concept.id}`;
        const mastery = masteryByConcept.get(concept.id);
        const score = mastery?.masteryScore ?? 0;
        const estimatedHours = concept.estimatedHours ?? (score >= 75 ? 2 : score >= 40 ? 4 : 6);
        cumulativeHours += estimatedHours;
        const daysOffset = calcDaysOffset(cumulativeHours);

        const rationale = mastery
          ? `Baseline mastery is ${mastery.masteryScore}% (${mastery.trend}); allocated ${estimatedHours}h.`
          : `No baseline assessment yet; allocated ${estimatedHours}h foundational study.`;

        items.push({
          id: itemId,
          title: `Master: ${concept.name}`,
          kind: 'concept',
          conceptId: concept.id,
          prerequisiteIds: prevItemId ? [prevItemId] : [],
          estimatedHours,
          dueDate: addDays(now, daysOffset),
          status: priorCompletedIds.has(itemId) ? 'completed' : 'pending',
          rationale,
        });
        prevItemId = itemId;
      }

      const practiceId = `item-practice-${course.id}`;
      cumulativeHours += 3;
      items.push({
        id: practiceId,
        title: `Applied Practice: ${course.title}`,
        kind: 'practice',
        prerequisiteIds: prevItemId ? [prevItemId] : [],
        estimatedHours: 3,
        dueDate: addDays(now, calcDaysOffset(cumulativeHours)),
        status: priorCompletedIds.has(practiceId) ? 'completed' : 'pending',
        rationale: 'Consolidate concepts with spaced practice before project work.',
      });
      prevItemId = practiceId;

      const projectId = `item-project-${course.id}`;
      cumulativeHours += 5;
      items.push({
        id: projectId,
        title: `Practical Project: ${course.title}`,
        kind: 'project',
        prerequisiteIds: [practiceId],
        estimatedHours: 5,
        dueDate: addDays(now, calcDaysOffset(cumulativeHours)),
        status: priorCompletedIds.has(projectId) ? 'completed' : 'pending',
        rationale: 'Build observable practical skill evidence aligned with your daily routine.',
      });
      prevItemId = projectId;
    }

    const milestoneId = `item-milestone-${primaryCourseId}`;
    items.push({
      id: milestoneId,
      title: `Milestone: ${effectiveGoal}`,
      kind: 'milestone',
      prerequisiteIds: prevItemId ? [prevItemId] : [],
      estimatedHours: 1,
      dueDate: addDays(now, calcDaysOffset(cumulativeHours + 1)),
      status: priorCompletedIds.has(milestoneId) ? 'completed' : 'pending',
      rationale: 'Target completion milestone for your daily routine.',
    });

    const timestamp = now.toISOString();
    return this.roadmapRepo.save({
      userId,
      courseId: primaryCourseId,
      courseIds: selectedIds,
      goal: effectiveGoal,
      dailyHours: effectiveDailyHours,
      weeklyHours: effectiveWeeklyHours,
      version: nextVersion,
      items,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  async getMyRoadmaps(userId: string): Promise<{
    active: RoadmapRecord | null;
    history: RoadmapRecord[];
  }> {
    const history = await this.roadmapRepo.listByUser(userId);
    return {
      active: history[0] ?? null,
      history,
    };
  }

  async updateItem(
    userId: string,
    roadmapId: string,
    itemId: string,
    patch: UpdateRoadmapItemInput,
  ): Promise<RoadmapRecord> {
    const roadmap = await this.roadmapRepo.findById(roadmapId);
    if (!roadmap) {
      throw new HttpError(404, 'Roadmap not found');
    }
    if (roadmap.userId !== userId) {
      throw new HttpError(403, 'Forbidden: cannot modify another learner roadmap');
    }

    const target = roadmap.items.find((i) => i.id === itemId);
    if (!target) {
      throw new HttpError(404, 'Roadmap item not found');
    }

    if (patch.status === 'completed') {
      const incompletePrereq = target.prerequisiteIds.find((preId) => {
        const prereq = roadmap.items.find((i) => i.id === preId);
        return prereq && prereq.status !== 'completed';
      });
      if (incompletePrereq) {
        throw new HttpError(
          400,
          'Complete prerequisite roadmap items before marking this complete',
        );
      }
    }

    const updatedItems = roadmap.items.map((item) =>
      item.id === itemId && patch.status ? { ...item, status: patch.status } : item,
    );

    // If goal or pace changed, record a new version so prior progress is never erased
    if (patch.goal !== undefined || patch.weeklyHours !== undefined) {
      const nextGoal = patch.goal ?? roadmap.goal;
      const nextWeeklyHours = patch.weeklyHours ?? roadmap.weeklyHours;
      const now = new Date();
      let cumulative = 0;
      const rescheduled = updatedItems.map((item) => {
        cumulative += item.estimatedHours;
        return {
          ...item,
          dueDate: addDays(now, Math.ceil((cumulative / nextWeeklyHours) * 7)),
        };
      });

      return this.roadmapRepo.save({
        userId: roadmap.userId,
        courseId: roadmap.courseId,
        goal: nextGoal,
        weeklyHours: nextWeeklyHours,
        version: roadmap.version + 1,
        items: rescheduled,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      });
    }

    return this.roadmapRepo.update({
      ...roadmap,
      items: updatedItems,
      updatedAt: new Date().toISOString(),
    });
  }
}
