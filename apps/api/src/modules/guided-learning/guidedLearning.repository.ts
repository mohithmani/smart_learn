import type {
  CodingPerformanceSummary,
  CourseProgressRecord,
  GuidedAssessmentQuestion,
  GuidedLearningSessionRecord,
  GuidedTopicAssessment,
  RevisionScheduleRecord,
} from '@focusly/shared';
import crypto from 'node:crypto';
import {
  CodingPerformanceModel,
  CourseProgressModel,
  GuidedLearningSessionModel,
  GuidedTopicAssessmentModel,
  RevisionScheduleModel,
} from './guidedLearning.model.js';

export interface GuidedLearningRepository {
  getCourseProgress(studentId: string, courseId: string): Promise<CourseProgressRecord | null>;
  listCourseProgress(studentId: string): Promise<CourseProgressRecord[]>;
  upsertCourseProgress(record: CourseProgressRecord): Promise<CourseProgressRecord>;

  createSession(
    session: Omit<GuidedLearningSessionRecord, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<GuidedLearningSessionRecord>;
  getSessionById(sessionId: string): Promise<GuidedLearningSessionRecord | null>;
  getLatestSession(
    studentId: string,
    courseId?: string,
  ): Promise<GuidedLearningSessionRecord | null>;
  listRecentSessions(studentId: string, limit?: number): Promise<GuidedLearningSessionRecord[]>;
  updateSession(session: GuidedLearningSessionRecord): Promise<GuidedLearningSessionRecord>;

  createRevisionSchedule(
    revision: Omit<RevisionScheduleRecord, 'id' | 'createdAt'>,
  ): Promise<RevisionScheduleRecord>;
  listRevisionSchedules(studentId: string): Promise<RevisionScheduleRecord[]>;

  getCodingPerformance(studentId: string): Promise<CodingPerformanceSummary | null>;
  upsertCodingPerformance(summary: CodingPerformanceSummary): Promise<CodingPerformanceSummary>;

  createAssessment(
    assessment: Omit<GuidedTopicAssessment, 'id' | 'createdAt'>,
  ): Promise<GuidedTopicAssessment>;
  getAssessmentById(assessmentId: string): Promise<GuidedTopicAssessment | null>;
  listAssessmentsBySession(studentId: string, sessionId: string): Promise<GuidedTopicAssessment[]>;
  updateAssessment(assessment: GuidedTopicAssessment): Promise<GuidedTopicAssessment>;
}

export class InMemoryGuidedLearningRepository implements GuidedLearningRepository {
  private readonly courseProgress = new Map<string, CourseProgressRecord>();
  private readonly sessions = new Map<string, GuidedLearningSessionRecord>();
  private readonly revisions = new Map<string, RevisionScheduleRecord>();
  private readonly codingPerf = new Map<string, CodingPerformanceSummary>();
  private readonly assessments = new Map<string, GuidedTopicAssessment>();

  async getCourseProgress(
    studentId: string,
    courseId: string,
  ): Promise<CourseProgressRecord | null> {
    const item = this.courseProgress.get(`${studentId}::${courseId}`);
    return item ? structuredClone(item) : null;
  }

  async listCourseProgress(studentId: string): Promise<CourseProgressRecord[]> {
    return Array.from(this.courseProgress.values())
      .filter((r) => r.studentId === studentId)
      .map((r) => structuredClone(r));
  }

  async upsertCourseProgress(record: CourseProgressRecord): Promise<CourseProgressRecord> {
    const next = structuredClone(record);
    this.courseProgress.set(`${record.studentId}::${record.courseId}`, next);
    return structuredClone(next);
  }

  async createSession(
    session: Omit<GuidedLearningSessionRecord, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<GuidedLearningSessionRecord> {
    const now = new Date().toISOString();
    const created: GuidedLearningSessionRecord = {
      ...structuredClone(session),
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    this.sessions.set(created.id, created);
    return structuredClone(created);
  }

  async getSessionById(sessionId: string): Promise<GuidedLearningSessionRecord | null> {
    const item = this.sessions.get(sessionId);
    return item ? structuredClone(item) : null;
  }

  async getLatestSession(
    studentId: string,
    courseId?: string,
  ): Promise<GuidedLearningSessionRecord | null> {
    const matches = Array.from(this.sessions.values())
      .filter((s) => s.studentId === studentId && (!courseId || s.courseId === courseId))
      .sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt));
    return matches[0] ? structuredClone(matches[0]) : null;
  }

  async listRecentSessions(studentId: string, limit = 10): Promise<GuidedLearningSessionRecord[]> {
    return Array.from(this.sessions.values())
      .filter((s) => s.studentId === studentId)
      .sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt))
      .slice(0, limit)
      .map((s) => structuredClone(s));
  }

  async updateSession(session: GuidedLearningSessionRecord): Promise<GuidedLearningSessionRecord> {
    const next = { ...structuredClone(session), updatedAt: new Date().toISOString() };
    this.sessions.set(next.id, next);
    return structuredClone(next);
  }

  async createRevisionSchedule(
    revision: Omit<RevisionScheduleRecord, 'id' | 'createdAt'>,
  ): Promise<RevisionScheduleRecord> {
    const created: RevisionScheduleRecord = {
      ...structuredClone(revision),
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.revisions.set(created.id, created);
    return structuredClone(created);
  }

  async listRevisionSchedules(studentId: string): Promise<RevisionScheduleRecord[]> {
    return Array.from(this.revisions.values())
      .filter((r) => r.studentId === studentId)
      .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor))
      .map((r) => structuredClone(r));
  }

  async getCodingPerformance(studentId: string): Promise<CodingPerformanceSummary | null> {
    const item = this.codingPerf.get(studentId);
    return item ? structuredClone(item) : null;
  }

  async upsertCodingPerformance(
    summary: CodingPerformanceSummary,
  ): Promise<CodingPerformanceSummary> {
    const next = structuredClone(summary);
    this.codingPerf.set(summary.studentId, next);
    return structuredClone(next);
  }

  async createAssessment(
    assessment: Omit<GuidedTopicAssessment, 'id' | 'createdAt'>,
  ): Promise<GuidedTopicAssessment> {
    const created: GuidedTopicAssessment = {
      ...structuredClone(assessment),
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.assessments.set(created.id, created);
    return structuredClone(created);
  }

  async getAssessmentById(assessmentId: string): Promise<GuidedTopicAssessment | null> {
    const item = this.assessments.get(assessmentId);
    return item ? structuredClone(item) : null;
  }

  async listAssessmentsBySession(
    studentId: string,
    sessionId: string,
  ): Promise<GuidedTopicAssessment[]> {
    return Array.from(this.assessments.values())
      .filter((a) => a.studentId === studentId && a.sessionId === sessionId)
      .sort((a, b) => a.attemptNumber - b.attemptNumber)
      .map((a) => structuredClone(a));
  }

  async updateAssessment(assessment: GuidedTopicAssessment): Promise<GuidedTopicAssessment> {
    const next = structuredClone(assessment);
    this.assessments.set(next.id, next);
    return structuredClone(next);
  }
}

export class MongooseGuidedLearningRepository implements GuidedLearningRepository {
  async getCourseProgress(
    studentId: string,
    courseId: string,
  ): Promise<CourseProgressRecord | null> {
    const doc = await CourseProgressModel.findOne({ studentId, courseId }).lean();
    if (!doc) return null;
    return {
      studentId: doc.studentId,
      courseId: doc.courseId,
      courseTitle: doc.courseTitle,
      enrolledAt: new Date(doc.enrolledAt).toISOString(),
      currentTopicId: doc.currentTopicId,
      overallPercent: doc.overallPercent,
      topics: doc.topics.map((t) => ({
        topicId: t.topicId,
        topicTitle: t.topicTitle,
        status: t.status,
        completedSections: [...t.completedSections],
        lastAssessmentScore: t.lastAssessmentScore,
        attemptsCount: t.attemptsCount,
        revisionDueAt: t.revisionDueAt ? new Date(t.revisionDueAt).toISOString() : undefined,
        updatedAt: new Date(t.updatedAt).toISOString(),
      })),
      updatedAt: new Date(doc.updatedAt).toISOString(),
    };
  }

  async listCourseProgress(studentId: string): Promise<CourseProgressRecord[]> {
    const docs = await CourseProgressModel.find({ studentId }).lean();
    return docs.map((doc) => ({
      studentId: doc.studentId,
      courseId: doc.courseId,
      courseTitle: doc.courseTitle,
      enrolledAt: new Date(doc.enrolledAt).toISOString(),
      currentTopicId: doc.currentTopicId,
      overallPercent: doc.overallPercent,
      topics: doc.topics.map((t) => ({
        topicId: t.topicId,
        topicTitle: t.topicTitle,
        status: t.status,
        completedSections: [...t.completedSections],
        lastAssessmentScore: t.lastAssessmentScore,
        attemptsCount: t.attemptsCount,
        revisionDueAt: t.revisionDueAt ? new Date(t.revisionDueAt).toISOString() : undefined,
        updatedAt: new Date(t.updatedAt).toISOString(),
      })),
      updatedAt: new Date(doc.updatedAt).toISOString(),
    }));
  }

  async upsertCourseProgress(record: CourseProgressRecord): Promise<CourseProgressRecord> {
    await CourseProgressModel.findOneAndUpdate(
      { studentId: record.studentId, courseId: record.courseId },
      {
        $set: {
          courseTitle: record.courseTitle,
          enrolledAt: new Date(record.enrolledAt),
          currentTopicId: record.currentTopicId,
          overallPercent: record.overallPercent,
          topics: record.topics.map((t) => ({
            ...t,
            revisionDueAt: t.revisionDueAt ? new Date(t.revisionDueAt) : undefined,
            updatedAt: new Date(t.updatedAt),
          })),
        },
      },
      { upsert: true, new: true },
    );
    return (await this.getCourseProgress(record.studentId, record.courseId)) ?? record;
  }

  async createSession(
    session: Omit<GuidedLearningSessionRecord, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<GuidedLearningSessionRecord> {
    const doc = await GuidedLearningSessionModel.create({
      ...session,
      lastActiveAt: new Date(session.lastActiveAt),
    });
    return {
      id: doc._id.toString(),
      studentId: doc.studentId,
      courseId: doc.courseId,
      courseTitle: doc.courseTitle,
      topicId: doc.topicId,
      topicTitle: doc.topicTitle,
      currentTeachingSection: doc.currentTeachingSection,
      completedSections: [...doc.completedSections],
      status: doc.status,
      elapsedSeconds: doc.elapsedSeconds,
      lastActiveAt: doc.lastActiveAt.toISOString(),
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  async getSessionById(sessionId: string): Promise<GuidedLearningSessionRecord | null> {
    const doc = await GuidedLearningSessionModel.findById(sessionId).lean();
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      studentId: doc.studentId,
      courseId: doc.courseId,
      courseTitle: doc.courseTitle,
      topicId: doc.topicId,
      topicTitle: doc.topicTitle,
      currentTeachingSection: doc.currentTeachingSection,
      completedSections: [...doc.completedSections],
      status: doc.status,
      elapsedSeconds: doc.elapsedSeconds,
      lastActiveAt: new Date(doc.lastActiveAt).toISOString(),
      createdAt: new Date(doc.createdAt).toISOString(),
      updatedAt: new Date(doc.updatedAt).toISOString(),
    };
  }

  async getLatestSession(
    studentId: string,
    courseId?: string,
  ): Promise<GuidedLearningSessionRecord | null> {
    const query = courseId ? { studentId, courseId } : { studentId };
    const doc = await GuidedLearningSessionModel.findOne(query).sort({ lastActiveAt: -1 }).lean();
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      studentId: doc.studentId,
      courseId: doc.courseId,
      courseTitle: doc.courseTitle,
      topicId: doc.topicId,
      topicTitle: doc.topicTitle,
      currentTeachingSection: doc.currentTeachingSection,
      completedSections: [...doc.completedSections],
      status: doc.status,
      elapsedSeconds: doc.elapsedSeconds,
      lastActiveAt: new Date(doc.lastActiveAt).toISOString(),
      createdAt: new Date(doc.createdAt).toISOString(),
      updatedAt: new Date(doc.updatedAt).toISOString(),
    };
  }

  async listRecentSessions(studentId: string, limit = 10): Promise<GuidedLearningSessionRecord[]> {
    const docs = await GuidedLearningSessionModel.find({ studentId })
      .sort({ lastActiveAt: -1 })
      .limit(limit)
      .lean();
    return docs.map((doc) => ({
      id: doc._id.toString(),
      studentId: doc.studentId,
      courseId: doc.courseId,
      courseTitle: doc.courseTitle,
      topicId: doc.topicId,
      topicTitle: doc.topicTitle,
      currentTeachingSection: doc.currentTeachingSection,
      completedSections: [...doc.completedSections],
      status: doc.status,
      elapsedSeconds: doc.elapsedSeconds,
      lastActiveAt: new Date(doc.lastActiveAt).toISOString(),
      createdAt: new Date(doc.createdAt).toISOString(),
      updatedAt: new Date(doc.updatedAt).toISOString(),
    }));
  }

  async updateSession(session: GuidedLearningSessionRecord): Promise<GuidedLearningSessionRecord> {
    const doc = await GuidedLearningSessionModel.findByIdAndUpdate(
      session.id,
      {
        $set: {
          currentTeachingSection: session.currentTeachingSection,
          completedSections: session.completedSections,
          status: session.status,
          elapsedSeconds: session.elapsedSeconds,
          lastActiveAt: new Date(session.lastActiveAt),
        },
      },
      { new: true },
    ).lean();
    if (!doc) return session;
    return {
      id: doc._id.toString(),
      studentId: doc.studentId,
      courseId: doc.courseId,
      courseTitle: doc.courseTitle,
      topicId: doc.topicId,
      topicTitle: doc.topicTitle,
      currentTeachingSection: doc.currentTeachingSection,
      completedSections: [...doc.completedSections],
      status: doc.status,
      elapsedSeconds: doc.elapsedSeconds,
      lastActiveAt: new Date(doc.lastActiveAt).toISOString(),
      createdAt: new Date(doc.createdAt).toISOString(),
      updatedAt: new Date(doc.updatedAt).toISOString(),
    };
  }

  async createRevisionSchedule(
    revision: Omit<RevisionScheduleRecord, 'id' | 'createdAt'>,
  ): Promise<RevisionScheduleRecord> {
    const doc = await RevisionScheduleModel.create({
      ...revision,
      scheduledFor: new Date(revision.scheduledFor),
      completedAt: revision.completedAt ? new Date(revision.completedAt) : undefined,
    });
    return {
      id: doc._id.toString(),
      studentId: doc.studentId,
      courseId: doc.courseId,
      topicId: doc.topicId,
      topicTitle: doc.topicTitle,
      reason: doc.reason,
      scheduledFor: doc.scheduledFor.toISOString(),
      status: doc.status,
      completedAt: doc.completedAt?.toISOString(),
      createdAt: doc.createdAt.toISOString(),
    };
  }

  async listRevisionSchedules(studentId: string): Promise<RevisionScheduleRecord[]> {
    const docs = await RevisionScheduleModel.find({ studentId }).sort({ scheduledFor: 1 }).lean();
    return docs.map((doc) => ({
      id: doc._id.toString(),
      studentId: doc.studentId,
      courseId: doc.courseId,
      topicId: doc.topicId,
      topicTitle: doc.topicTitle,
      reason: doc.reason,
      scheduledFor: new Date(doc.scheduledFor).toISOString(),
      status: doc.status,
      completedAt: doc.completedAt ? new Date(doc.completedAt).toISOString() : undefined,
      createdAt: new Date(doc.createdAt).toISOString(),
    }));
  }

  async getCodingPerformance(studentId: string): Promise<CodingPerformanceSummary | null> {
    const doc = await CodingPerformanceModel.findOne({ studentId }).lean();
    if (!doc) return null;
    return {
      studentId: doc.studentId,
      totalSolved: doc.totalSolved,
      streakDays: doc.streakDays,
      platformCounts: { ...doc.platformCounts },
      recentTopics: [...doc.recentTopics],
      updatedAt: new Date(doc.updatedAt).toISOString(),
    };
  }

  async upsertCodingPerformance(
    summary: CodingPerformanceSummary,
  ): Promise<CodingPerformanceSummary> {
    await CodingPerformanceModel.findOneAndUpdate(
      { studentId: summary.studentId },
      {
        $set: {
          totalSolved: summary.totalSolved,
          streakDays: summary.streakDays,
          platformCounts: summary.platformCounts,
          recentTopics: summary.recentTopics,
        },
      },
      { upsert: true, new: true },
    );
    return (await this.getCodingPerformance(summary.studentId)) ?? summary;
  }

  async createAssessment(
    assessment: Omit<GuidedTopicAssessment, 'id' | 'createdAt'>,
  ): Promise<GuidedTopicAssessment> {
    const doc = await GuidedTopicAssessmentModel.create({
      ...assessment,
      evaluatedAt: assessment.evaluatedAt ? new Date(assessment.evaluatedAt) : undefined,
    });
    return {
      id: doc._id.toString(),
      sessionId: doc.sessionId,
      studentId: doc.studentId,
      courseId: doc.courseId,
      topicId: doc.topicId,
      topicTitle: doc.topicTitle,
      attemptNumber: doc.attemptNumber,
      masteryThresholdPercent: doc.masteryThresholdPercent,
      questions: (doc.questions as unknown as GuidedAssessmentQuestion[]) ?? [],
      status: doc.status,
      scorePercent: doc.scorePercent,
      passed: doc.passed,
      weakConcepts: [...doc.weakConcepts],
      masteredConcepts: [...doc.masteredConcepts],
      prerequisiteReviewRecommended: doc.prerequisiteReviewRecommended,
      revisionGuidance: doc.revisionGuidance,
      whiteboardDiagramPrompt: doc.whiteboardDiagramPrompt,
      createdAt: doc.createdAt.toISOString(),
      evaluatedAt: doc.evaluatedAt?.toISOString(),
    };
  }

  async getAssessmentById(assessmentId: string): Promise<GuidedTopicAssessment | null> {
    const doc = await GuidedTopicAssessmentModel.findById(assessmentId).lean();
    if (!doc) return null;
    return {
      id: doc._id.toString(),
      sessionId: doc.sessionId,
      studentId: doc.studentId,
      courseId: doc.courseId,
      topicId: doc.topicId,
      topicTitle: doc.topicTitle,
      attemptNumber: doc.attemptNumber,
      masteryThresholdPercent: doc.masteryThresholdPercent,
      questions: (doc.questions as unknown as GuidedAssessmentQuestion[]) ?? [],
      status: doc.status,
      scorePercent: doc.scorePercent,
      passed: doc.passed,
      weakConcepts: [...doc.weakConcepts],
      masteredConcepts: [...doc.masteredConcepts],
      prerequisiteReviewRecommended: doc.prerequisiteReviewRecommended,
      revisionGuidance: doc.revisionGuidance,
      whiteboardDiagramPrompt: doc.whiteboardDiagramPrompt,
      createdAt: new Date(doc.createdAt).toISOString(),
      evaluatedAt: doc.evaluatedAt ? new Date(doc.evaluatedAt).toISOString() : undefined,
    };
  }

  async listAssessmentsBySession(
    studentId: string,
    sessionId: string,
  ): Promise<GuidedTopicAssessment[]> {
    const docs = await GuidedTopicAssessmentModel.find({ studentId, sessionId })
      .sort({ attemptNumber: 1 })
      .lean();
    return docs.map((doc) => ({
      id: doc._id.toString(),
      sessionId: doc.sessionId,
      studentId: doc.studentId,
      courseId: doc.courseId,
      topicId: doc.topicId,
      topicTitle: doc.topicTitle,
      attemptNumber: doc.attemptNumber,
      masteryThresholdPercent: doc.masteryThresholdPercent,
      questions: (doc.questions as unknown as GuidedAssessmentQuestion[]) ?? [],
      status: doc.status,
      scorePercent: doc.scorePercent,
      passed: doc.passed,
      weakConcepts: [...doc.weakConcepts],
      masteredConcepts: [...doc.masteredConcepts],
      prerequisiteReviewRecommended: doc.prerequisiteReviewRecommended,
      revisionGuidance: doc.revisionGuidance,
      whiteboardDiagramPrompt: doc.whiteboardDiagramPrompt,
      createdAt: new Date(doc.createdAt).toISOString(),
      evaluatedAt: doc.evaluatedAt ? new Date(doc.evaluatedAt).toISOString() : undefined,
    }));
  }

  async updateAssessment(assessment: GuidedTopicAssessment): Promise<GuidedTopicAssessment> {
    const doc = await GuidedTopicAssessmentModel.findByIdAndUpdate(
      assessment.id,
      {
        $set: {
          status: assessment.status,
          scorePercent: assessment.scorePercent,
          passed: assessment.passed,
          weakConcepts: assessment.weakConcepts,
          masteredConcepts: assessment.masteredConcepts,
          prerequisiteReviewRecommended: assessment.prerequisiteReviewRecommended,
          revisionGuidance: assessment.revisionGuidance,
          whiteboardDiagramPrompt: assessment.whiteboardDiagramPrompt,
          evaluatedAt: assessment.evaluatedAt ? new Date(assessment.evaluatedAt) : undefined,
        },
      },
      { new: true },
    ).lean();
    if (!doc) return assessment;
    return {
      ...assessment,
      evaluatedAt: doc.evaluatedAt
        ? new Date(doc.evaluatedAt).toISOString()
        : assessment.evaluatedAt,
    };
  }
}
