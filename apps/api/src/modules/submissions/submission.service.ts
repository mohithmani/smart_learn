import type {
  CreateSubmissionInput,
  ProgressSummary,
  ReviewSubmissionInput,
  SubmissionRecord,
} from '@focusly/shared';
import { HttpError } from '../auth/auth.service.js';
import type { MasteryService } from '../mastery/mastery.service.js';
import type { SubmissionRepository } from './submission.repository.js';

export class SubmissionService {
  constructor(
    private readonly repo: SubmissionRepository,
    private readonly masteryService: MasteryService,
  ) {}

  async submitWork(userId: string, input: CreateSubmissionInput): Promise<SubmissionRecord> {
    const project = await this.repo.findProjectById(input.projectId);
    if (!project) {
      throw new HttpError(404, 'Project or assessment task not found');
    }

    const lower = input.content.toLowerCase();
    let score = 0;
    const matched: string[] = [];
    const missed: string[] = [];

    // Deterministic structural/rubric evaluation (never executes untrusted code)
    for (const criterion of project.rubricCriteria) {
      const hit = criterion.keywords.some((kw) => lower.includes(kw.toLowerCase()));
      if (hit) {
        score += criterion.maxPoints;
        matched.push(criterion.label);
      } else {
        missed.push(criterion.label);
      }
    }

    const now = new Date().toISOString();
    const evidence =
      matched.length > 0
        ? `Passed rubric/test criteria: ${matched.join('; ')}.`
        : 'No rubric criteria matched.';
    const feedback =
      missed.length > 0
        ? `Actionable next step — address missing criteria: ${missed.join('; ')}. You may retry or appeal for instructor review.`
        : 'All deterministic/rubric criteria satisfied.';

    const record = await this.repo.save({
      userId,
      projectId: project.id,
      courseId: project.courseId,
      conceptId: project.conceptId,
      mode: input.mode,
      content: input.content,
      score,
      maxScore: project.maxScore,
      status: 'evaluated',
      feedback,
      evidence,
      submittedAt: now,
      evaluatedAt: now,
    });

    // Update mastery ONLY after evaluation
    await this.masteryService.recordScoredEvidence(userId, project.conceptId, project.conceptName, {
      sourceType: 'practice',
      sourceId: record.id,
      score,
      maxScore: project.maxScore,
      summary: `${input.mode}: ${score}/${project.maxScore}`,
      recordedAt: now,
    });

    return record;
  }

  async appealSubmission(
    userId: string,
    submissionId: string,
    reason: string,
  ): Promise<SubmissionRecord> {
    const existing = await this.repo.findById(submissionId);
    if (!existing) throw new HttpError(404, 'Submission not found');
    if (existing.userId !== userId) {
      throw new HttpError(403, 'Forbidden: cannot appeal another learner submission');
    }

    return this.repo.update({
      ...existing,
      status: 'appeal_requested',
      appealReason: reason,
    });
  }

  async reviewSubmission(
    reviewerId: string,
    submissionId: string,
    input: ReviewSubmissionInput,
  ): Promise<SubmissionRecord> {
    const existing = await this.repo.findById(submissionId);
    if (!existing) throw new HttpError(404, 'Submission not found');
    if (input.adjustedScore > existing.maxScore) {
      throw new HttpError(400, `Adjusted score cannot exceed maxScore (${existing.maxScore})`);
    }

    const now = new Date().toISOString();
    const updated = await this.repo.update({
      ...existing,
      score: input.adjustedScore,
      status: 'reviewed',
      feedback: input.reviewerFeedback,
      reviewerId,
      evaluatedAt: now,
    });

    const project = await this.repo.findProjectById(existing.projectId);
    await this.masteryService.recordScoredEvidence(
      existing.userId,
      existing.conceptId,
      project?.conceptName ?? existing.conceptId,
      {
        sourceType: 'instructor_review',
        sourceId: updated.id,
        score: updated.score,
        maxScore: updated.maxScore,
        summary: `Instructor review (${input.resolution}): ${updated.score}/${updated.maxScore}`,
        recordedAt: now,
      },
    );

    return updated;
  }

  async getProgressSummary(userId: string): Promise<ProgressSummary> {
    const masteryList = await this.masteryService.listForLearner(userId);
    const submissions = await this.repo.listByUser(userId);

    const masteredConcepts = masteryList.filter((m) => m.masteryScore >= 75).length;
    const averageMastery =
      masteryList.length > 0
        ? Math.round(masteryList.reduce((sum, m) => sum + m.masteryScore, 0) / masteryList.length)
        : 0;

    const spacedPracticeDue = masteryList
      .filter((m) => m.masteryScore < 75)
      .map((m) => ({
        conceptId: m.conceptId,
        conceptName: m.conceptName,
        masteryScore: m.masteryScore,
        reason: m.recommendationReason,
      }));

    return {
      userId,
      masteredConcepts,
      totalTrackedConcepts: masteryList.length,
      averageMastery,
      completedSubmissions: submissions.length,
      spacedPracticeDue,
    };
  }
}
