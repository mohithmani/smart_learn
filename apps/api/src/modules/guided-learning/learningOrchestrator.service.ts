import {
  TEACHING_SECTIONS,
  type CodingPerformanceSummary,
  type CourseProgressRecord,
  type CourseTopicProgressEntry,
  type GuidedAssessmentQuestion,
  type GuidedCodeEvaluationResult,
  type GuidedCodingProblem,
  type GuidedLearningSessionRecord,
  type GuidedTopicAssessment,
  type LearnerMemorySnapshot,
  type LearningPathStatus,
  type RunGuidedCodeInput,
  type StartGuidedLearningInput,
  type SubmitGuidedAssessmentInput,
  type TeachingSectionId,
  type UpdateGuidedSessionInput,
} from '@focusly/shared';
import vm from 'node:vm';
import { HttpError } from '../auth/auth.service.js';
import type { AssessmentRepository } from '../assessments/assessment.repository.js';
import type { ThreeLevelAssessmentRepository } from '../assessments/threeLevelAssessment.repository.js';
import type { CatalogueRepository } from '../catalogue/catalogue.repository.js';
import { findCsSyllabusById } from '../catalogue/csSpecializations.data.js';
import type { LearnerProfileRepository } from '../learner-profiles/learnerProfile.repository.js';
import type { MasteryRepository } from '../mastery/mastery.repository.js';
import type { MasteryService } from '../mastery/mastery.service.js';
import type { RemedialRepository } from '../remedial/remedial.repository.js';
import type { GuidedLearningRepository } from './guidedLearning.repository.js';

const STATUS_PRIORITY: Record<LearningPathStatus, number> = {
  'Revision Required': 1,
  'In Progress': 2,
  'Teaching Completed': 3,
  'Assessment Pending': 4,
  Scheduled: 5,
  'Not Started': 6,
  Completed: 7,
  Mastered: 8,
};

function computeOverallPercent(topics: CourseTopicProgressEntry[]): number {
  if (topics.length === 0) return 0;
  let score = 0;
  for (const t of topics) {
    if (t.status === 'Mastered' || t.status === 'Completed') {
      score += 1;
    } else if (t.status === 'Teaching Completed' || t.status === 'Assessment Pending') {
      score += 0.6;
    } else if (t.status === 'In Progress' || t.status === 'Revision Required') {
      score += 0.3;
    }
  }
  return Math.round((score / topics.length) * 100);
}

function nextSectionAfter(
  current: TeachingSectionId,
  completed: TeachingSectionId[],
): TeachingSectionId {
  const idx = TEACHING_SECTIONS.indexOf(current);
  for (let i = idx + 1; i < TEACHING_SECTIONS.length; i += 1) {
    const candidate = TEACHING_SECTIONS[i]!;
    if (!completed.includes(candidate)) return candidate;
  }
  return TEACHING_SECTIONS[TEACHING_SECTIONS.length - 1]!;
}

export interface LearningOrchestratorDeps {
  guidedRepo: GuidedLearningRepository;
  profileRepo: LearnerProfileRepository;
  masteryRepo: MasteryRepository;
  catalogueRepo: CatalogueRepository;
  remedialRepo?: RemedialRepository;
  threeLevelRepo?: ThreeLevelAssessmentRepository;
  masteryService?: MasteryService;
  assessmentRepo?: AssessmentRepository;
  defaultMasteryThresholdPercent?: number;
}

export class LearningOrchestratorService {
  constructor(private readonly deps: LearningOrchestratorDeps) {}

  /**
   * Aggregates persistent learner memory across learner_profiles, course_progress,
   * concept_mastery, assessment_attempts, revision_schedules, learning_sessions, and coding_performance.
   */
  async getLearnerMemory(studentId: string): Promise<LearnerMemorySnapshot> {
    const [profile, courseProgress, masteryRecords, revisions, sessions, codingPerf, adaptive] =
      await Promise.all([
        this.deps.profileRepo.findByUserId(studentId),
        this.deps.guidedRepo.listCourseProgress(studentId),
        this.deps.masteryRepo.listByLearner(studentId),
        this.deps.guidedRepo.listRevisionSchedules(studentId),
        this.deps.guidedRepo.listRecentSessions(studentId, 10),
        this.deps.guidedRepo.getCodingPerformance(studentId),
        this.deps.remedialRepo?.getProfile(studentId) ?? Promise.resolve(null),
      ]);

    const weakConcepts = Array.from(
      new Set([
        ...masteryRecords.filter((m) => m.masteryScore < 60).map((m) => m.conceptName),
        ...(adaptive?.conceptsRequiringRevision ?? []),
      ]),
    );
    const masteredConcepts = Array.from(
      new Set([
        ...masteryRecords
          .filter((m) => m.masteryScore >= 85 || m.trend === 'stable')
          .map((m) => m.conceptName),
        ...(adaptive?.conceptsMastered ?? []),
      ]),
    );

    const recentAssessments = (adaptive?.previousScores ?? []).map((scorePercent, idx) => ({
      assessmentId: `attempt-${idx + 1}`,
      courseId: courseProgress[0]?.courseId ?? 'general',
      scorePercent,
      submittedAt: adaptive?.updatedAt ?? new Date().toISOString(),
    }));

    const codingPerformance: CodingPerformanceSummary = codingPerf ?? {
      studentId,
      totalSolved: 0,
      streakDays: 0,
      platformCounts: { leetcode: 0, codechef: 0, hackerrank: 0 },
      recentTopics: [],
      updatedAt: new Date().toISOString(),
    };

    return {
      studentId,
      learnerProfile: profile
        ? {
            educationLevel: profile.educationLevel,
            targetCareerPathway: profile.careerPurpose || profile.careerPathId || undefined,
            weeklyStudyHours: profile.weeklyHoursTarget,
            workingLearningPreference: adaptive?.workingLearningPreference,
          }
        : null,
      courseProgress,
      conceptMastery: masteryRecords.map((m) => ({
        courseId: 'general',
        conceptId: m.conceptId,
        conceptName: m.conceptName,
        masteryScore: m.masteryScore,
        status: m.trend,
      })),
      weakConcepts,
      masteredConcepts,
      recentAssessments,
      revisionSchedules: revisions,
      recentSessions: sessions,
      codingPerformance,
    };
  }

  /**
   * Loads or initializes course_progress for a specialization or course,
   * synchronizing with existing mastery & three-level assessment records.
   */
  async getOrInitCourseProgress(
    studentId: string,
    courseId: string,
  ): Promise<CourseProgressRecord> {
    const existing = await this.deps.guidedRepo.getCourseProgress(studentId, courseId);
    if (existing) return existing;

    const now = new Date().toISOString();
    const spec = findCsSyllabusById(courseId);
    if (spec) {
      const [masteryRecords, latestThreeLevel] = await Promise.all([
        this.deps.masteryRepo.listByLearner(studentId),
        this.deps.threeLevelRepo?.findLatestByUserAndSpecialization(
          studentId,
          spec.specializationId,
        ) ?? Promise.resolve(null),
      ]);
      const masteryByConcept = new Map(masteryRecords.map((m) => [m.conceptId, m]));
      const evaluatedConceptIds = new Set(
        latestThreeLevel?.status === 'completed' ? latestThreeLevel.selectedConceptIds : [],
      );
      const attemptedConceptIds = new Set(latestThreeLevel?.selectedConceptIds ?? []);

      const topics: CourseTopicProgressEntry[] = spec.levels.flatMap((lvl) =>
        lvl.topics.map((t) => {
          const mastery = masteryByConcept.get(t.id);
          let status: LearningPathStatus = 'Not Started';
          if (mastery && mastery.masteryScore >= 85) {
            status = 'Mastered';
          } else if (evaluatedConceptIds.has(t.id) && (!mastery || mastery.masteryScore >= 60)) {
            status = 'Completed';
          } else if (mastery && mastery.masteryScore < 60 && attemptedConceptIds.has(t.id)) {
            status = 'Revision Required';
          } else if (attemptedConceptIds.has(t.id)) {
            status = 'Assessment Pending';
          }
          return {
            topicId: t.id,
            topicTitle: t.title,
            status,
            completedSections:
              status === 'Completed' || status === 'Mastered' ? [...TEACHING_SECTIONS] : [],
            lastAssessmentScore: mastery?.masteryScore,
            attemptsCount: mastery?.evidence.length ?? 0,
            updatedAt: now,
          };
        }),
      );

      const firstPending = topics.find((t) => t.status !== 'Completed' && t.status !== 'Mastered');
      const record: CourseProgressRecord = {
        studentId,
        courseId: spec.specializationId,
        courseTitle: spec.name,
        enrolledAt: now,
        currentTopicId: firstPending?.topicId ?? topics[0]?.topicId ?? null,
        overallPercent: computeOverallPercent(topics),
        topics,
        updatedAt: now,
      };
      return this.deps.guidedRepo.upsertCourseProgress(record);
    }

    const course = await this.deps.catalogueRepo.findCourseById(courseId);
    const title = course?.title ?? courseId;
    const topics: CourseTopicProgressEntry[] = (course?.modules ?? []).map((m, idx) => ({
      topicId: m.id,
      topicTitle: m.title,
      status: idx === 0 ? 'Scheduled' : 'Not Started',
      completedSections: [],
      attemptsCount: 0,
      updatedAt: now,
    }));
    if (topics.length === 0) {
      topics.push({
        topicId: `${courseId}-core`,
        topicTitle: `${title} Core Fundamentals`,
        status: 'Scheduled',
        completedSections: [],
        attemptsCount: 0,
        updatedAt: now,
      });
    }

    const record: CourseProgressRecord = {
      studentId,
      courseId,
      courseTitle: title,
      enrolledAt: now,
      currentTopicId: topics[0]?.topicId ?? null,
      overallPercent: 0,
      topics,
      updatedAt: now,
    };
    return this.deps.guidedRepo.upsertCourseProgress(record);
  }

  /**
   * Picks the next pending concept deterministically from course_progress + learner memory
   * and creates or resumes a persistent GuidedLearningSession.
   */
  async startGuidedLearning(
    studentId: string,
    input: StartGuidedLearningInput,
  ): Promise<{
    session: GuidedLearningSessionRecord;
    nextConcept: CourseTopicProgressEntry;
    courseProgress: CourseProgressRecord;
    learnerMemory: LearnerMemorySnapshot;
  }> {
    const [courseProgress, learnerMemory] = await Promise.all([
      this.getOrInitCourseProgress(studentId, input.courseId),
      this.getLearnerMemory(studentId),
    ]);

    const sortedCandidates = [...courseProgress.topics].sort(
      (a, b) => (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9),
    );
    const nextConcept =
      (input.topicId
        ? courseProgress.topics.find((t) => t.topicId === input.topicId)
        : undefined) ??
      sortedCandidates.find((t) => t.status !== 'Completed' && t.status !== 'Mastered') ??
      courseProgress.topics[0];

    if (!nextConcept) {
      throw new HttpError(404, 'No topics found for this course.');
    }

    // Resume existing session if it matches this course + topic and isn't finished
    const latestSession = await this.deps.guidedRepo.getLatestSession(studentId, input.courseId);
    if (
      latestSession &&
      latestSession.topicId === nextConcept.topicId &&
      latestSession.status !== 'Completed' &&
      latestSession.status !== 'Mastered'
    ) {
      const resumed = await this.deps.guidedRepo.updateSession({
        ...latestSession,
        lastActiveAt: new Date().toISOString(),
      });
      return {
        session: resumed,
        nextConcept,
        courseProgress,
        learnerMemory,
      };
    }

    // Mark topic as In Progress in course_progress if it was Not Started or Scheduled
    const now = new Date().toISOString();
    const updatedTopics = courseProgress.topics.map((t) =>
      t.topicId === nextConcept.topicId && (t.status === 'Not Started' || t.status === 'Scheduled')
        ? { ...t, status: 'In Progress' as LearningPathStatus, updatedAt: now }
        : t,
    );
    const updatedProgress = await this.deps.guidedRepo.upsertCourseProgress({
      ...courseProgress,
      currentTopicId: nextConcept.topicId,
      overallPercent: computeOverallPercent(updatedTopics),
      topics: updatedTopics,
      updatedAt: now,
    });

    const initialSection = nextSectionAfter('concept_overview', nextConcept.completedSections);
    const session = await this.deps.guidedRepo.createSession({
      studentId,
      courseId: updatedProgress.courseId,
      courseTitle: updatedProgress.courseTitle,
      topicId: nextConcept.topicId,
      topicTitle: nextConcept.topicTitle,
      currentTeachingSection:
        nextConcept.completedSections.length === 0 ? 'concept_overview' : initialSection,
      completedSections: [...nextConcept.completedSections],
      status:
        nextConcept.status === 'Not Started' || nextConcept.status === 'Scheduled'
          ? 'In Progress'
          : nextConcept.status,
      elapsedSeconds: 0,
      lastActiveAt: now,
    });

    const refreshedConcept =
      updatedProgress.topics.find((t) => t.topicId === nextConcept.topicId) ?? nextConcept;

    return {
      session,
      nextConcept: refreshedConcept,
      courseProgress: updatedProgress,
      learnerMemory,
    };
  }

  /**
   * Persists teaching section completion, learning status, and lastActiveAt,
   * and synchronizes course_progress and revision_schedules in MongoDB.
   */
  async updateSessionProgress(
    studentId: string,
    sessionId: string,
    patch: UpdateGuidedSessionInput,
  ): Promise<{
    session: GuidedLearningSessionRecord;
    courseProgress: CourseProgressRecord;
  }> {
    const existing = await this.deps.guidedRepo.getSessionById(sessionId);
    if (!existing) {
      throw new HttpError(404, 'Guided learning session not found.');
    }
    if (existing.studentId !== studentId) {
      throw new HttpError(403, 'You do not have access to this learning session.');
    }

    const now = new Date().toISOString();
    const completedSections = [...existing.completedSections];
    if (patch.completedSection && !completedSections.includes(patch.completedSection)) {
      completedSections.push(patch.completedSection);
    }

    let nextStatus: LearningPathStatus = patch.status ?? existing.status;
    let nextSection: TeachingSectionId =
      patch.currentTeachingSection ?? existing.currentTeachingSection;

    if (patch.completedSection) {
      if (completedSections.length >= TEACHING_SECTIONS.length) {
        if (!patch.status) {
          nextStatus = 'Assessment Pending';
        }
      } else if (!patch.currentTeachingSection) {
        nextSection = nextSectionAfter(patch.completedSection, completedSections);
      }
    }

    const updatedSession = await this.deps.guidedRepo.updateSession({
      ...existing,
      currentTeachingSection: nextSection,
      completedSections,
      status: nextStatus,
      elapsedSeconds: existing.elapsedSeconds + (patch.elapsedSecondsDelta ?? 0),
      lastActiveAt: now,
    });

    const progress = await this.getOrInitCourseProgress(studentId, existing.courseId);
    const updatedTopics = progress.topics.map((t) =>
      t.topicId === existing.topicId
        ? {
            ...t,
            status: nextStatus,
            completedSections,
            revisionDueAt:
              nextStatus === 'Revision Required'
                ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
                : t.revisionDueAt,
            updatedAt: now,
          }
        : t,
    );

    const nextPending = updatedTopics.find(
      (t) => t.status !== 'Completed' && t.status !== 'Mastered',
    );
    const updatedProgress = await this.deps.guidedRepo.upsertCourseProgress({
      ...progress,
      currentTopicId: nextPending?.topicId ?? progress.currentTopicId,
      overallPercent: computeOverallPercent(updatedTopics),
      topics: updatedTopics,
      updatedAt: now,
    });

    if (nextStatus === 'Revision Required') {
      await this.deps.guidedRepo.createRevisionSchedule({
        studentId,
        courseId: existing.courseId,
        topicId: existing.topicId,
        topicTitle: existing.topicTitle,
        reason: patch.revisionReason ?? 'Flagged for revision during guided learning.',
        scheduledFor: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        status: 'pending',
      });
    }

    return {
      session: updatedSession,
      courseProgress: updatedProgress,
    };
  }

  /**
   * Part 3: Generates a fresh topic assessment covering conceptual, application,
   * and practical dimensions based on the concepts actually taught in the session.
   */
  async generateTopicAssessment(
    studentId: string,
    sessionId: string,
    masteryThresholdPercent?: number,
  ): Promise<GuidedTopicAssessment> {
    const session = await this.deps.guidedRepo.getSessionById(sessionId);
    if (!session) throw new HttpError(404, 'Guided learning session not found.');
    if (session.studentId !== studentId) {
      throw new HttpError(403, 'You do not have access to this learning session.');
    }

    const previousAttempts = await this.deps.guidedRepo.listAssessmentsBySession(
      studentId,
      sessionId,
    );
    const attemptNumber = previousAttempts.length + 1;
    const threshold = masteryThresholdPercent ?? this.deps.defaultMasteryThresholdPercent ?? 70;

    const lowerTopic = `${session.courseTitle} ${session.topicTitle}`.toLowerCase();
    const isJavaOop =
      lowerTopic.includes('java') ||
      lowerTopic.includes('inheritance') ||
      lowerTopic.includes('polymorphism') ||
      lowerTopic.includes('oop');

    const questions: GuidedAssessmentQuestion[] = isJavaOop
      ? this.buildJavaOopQuestions(session.topicTitle, attemptNumber)
      : this.buildTopicQuestions(session.topicTitle, attemptNumber);

    return this.deps.guidedRepo.createAssessment({
      sessionId: session.id,
      studentId,
      courseId: session.courseId,
      topicId: session.topicId,
      topicTitle: session.topicTitle,
      attemptNumber,
      masteryThresholdPercent: threshold,
      questions,
      status: 'pending',
      weakConcepts: [],
      masteredConcepts: [],
    });
  }

  private buildJavaOopQuestions(
    topicTitle: string,
    attemptNumber: number,
  ): GuidedAssessmentQuestion[] {
    if (attemptNumber % 2 === 1) {
      return [
        {
          id: `q-${attemptNumber}-1`,
          category: 'conceptual',
          conceptName: 'Java Inheritance',
          type: 'mcq',
          prompt: `(${topicTitle}) Which keyword allows a Java subclass to inherit fields and methods from a superclass?`,
          options: [
            { id: 'a', text: 'extends' },
            { id: 'b', text: 'implements' },
            { id: 'c', text: 'inherits' },
          ],
          correctOptionId: 'a',
          explanation: 'In Java, a subclass uses `extends` to inherit from a superclass.',
        },
        {
          id: 'q-' + attemptNumber + '-2',
          category: 'application',
          conceptName: 'Runtime Polymorphism & Overriding',
          type: 'mcq',
          prompt:
            'Given `Animal a = new Dog(); a.speak();` where `Dog` overrides `speak()`, which method executes at runtime?',
          options: [
            { id: 'a', text: 'Dog.speak() via dynamic method dispatch' },
            { id: 'b', text: 'Animal.speak() because the reference type is Animal' },
            { id: 'c', text: 'A compile-time error occurs' },
          ],
          correctOptionId: 'a',
          explanation:
            'Java resolves overridden instance methods at runtime using dynamic method dispatch based on the actual object type (`Dog`).',
        },
        {
          id: `q-${attemptNumber}-3`,
          category: 'practical',
          conceptName: 'Polymorphic Design & super()',
          type: 'short_answer',
          prompt:
            'Explain briefly how `@Override` and `super` work together when customizing an inherited method in Java.',
          expectedKeywords: ['override', 'super', 'parent', 'subclass'],
          explanation:
            '`@Override` verifies the method signature matches the parent class, and `super` invokes the parent implementation when needed.',
        },
      ];
    }

    return [
      {
        id: `q-${attemptNumber}-1`,
        category: 'conceptual',
        conceptName: 'Method Overloading vs Overriding',
        type: 'mcq',
        prompt: `(${topicTitle} · Fresh Attempt #${attemptNumber}) What distinguishes method overriding from method overloading in Java?`,
        options: [
          {
            id: 'a',
            text: 'Overriding redefines a superclass method with the same signature in a subclass; overloading uses different parameter lists.',
          },
          {
            id: 'b',
            text: 'Overriding only happens inside a single class with different return types.',
          },
          { id: 'c', text: 'Overloading requires the `extends` keyword.' },
        ],
        correctOptionId: 'a',
        explanation:
          'Overriding provides runtime polymorphism across inheritance hierarchies, whereas overloading is compile-time polymorphism.',
      },
      {
        id: `q-${attemptNumber}-2`,
        category: 'application',
        conceptName: 'Java Inheritance & Constructors',
        type: 'mcq',
        prompt:
          'How does a Java subclass constructor invoke a parameterized constructor of its parent class?',
        options: [
          { id: 'a', text: 'By calling super(args) as the first statement in the constructor' },
          { id: 'b', text: 'By calling this.parent(args)' },
          { id: 'c', text: 'Subclasses cannot call parent constructors' },
        ],
        correctOptionId: 'a',
        explanation:
          '`super(args)` must be the first statement when chaining to a superclass constructor.',
      },
      {
        id: `q-${attemptNumber}-3`,
        category: 'practical',
        conceptName: 'Runtime Polymorphism',
        type: 'short_answer',
        prompt:
          'Describe a practical benefit of storing `Dog` and `Cat` instances in a `List<Animal>` and calling `speak()`.',
        expectedKeywords: ['polymorphism', 'override', 'subclass', 'dispatch'],
        explanation:
          'Polymorphism lets you process diverse subclass objects uniformly through a shared superclass contract.',
      },
    ];
  }

  private buildTopicQuestions(
    topicTitle: string,
    attemptNumber: number,
  ): GuidedAssessmentQuestion[] {
    return [
      {
        id: `q-${attemptNumber}-1`,
        category: 'conceptual',
        conceptName: `${topicTitle} Fundamentals`,
        type: 'mcq',
        prompt: `(Attempt #${attemptNumber}) What is the primary engineering purpose of ${topicTitle}?`,
        options: [
          {
            id: 'a',
            text: `Structuring maintainable, predictable behavior around ${topicTitle} principles`,
          },
          { id: 'b', text: 'Bypassing validation and error handling completely' },
          { id: 'c', text: 'Replacing automated testing in production' },
        ],
        correctOptionId: 'a',
        explanation: `${topicTitle} improves reliability, clarity, and maintainability.`,
      },
      {
        id: `q-${attemptNumber}-2`,
        category: 'application',
        conceptName: `${topicTitle} Application`,
        type: 'mcq',
        prompt: `When applying ${topicTitle} in a real project, which practice prevents regressions?`,
        options: [
          {
            id: 'a',
            text: 'Validating inputs/boundaries and verifying edge cases with focused checks',
          },
          { id: 'b', text: 'Hardcoding secrets and skipping boundary checks' },
          { id: 'c', text: 'Duplicating logic across unrelated modules' },
        ],
        correctOptionId: 'a',
        explanation: 'Boundary validation and edge-case checks prevent silent failures.',
      },
      {
        id: `q-${attemptNumber}-3`,
        category: 'practical',
        conceptName: `${topicTitle} Practical Implementation`,
        type: 'short_answer',
        prompt: `Summarize one concrete real-world scenario where ${topicTitle} solves a practical problem.`,
        expectedKeywords: ['data', 'validate', 'system', 'example'],
        explanation: `Practical application connects ${topicTitle} directly to production workflows.`,
      },
    ];
  }

  /**
   * Evaluates topic assessment answers, updates learner memory (preserving previous attempts),
   * triggers adaptive revision if below threshold, or records mastery & advances progression.
   */
  async submitTopicAssessment(
    studentId: string,
    assessmentId: string,
    input: SubmitGuidedAssessmentInput,
  ): Promise<{
    assessment: GuidedTopicAssessment;
    courseProgress: CourseProgressRecord;
    session: GuidedLearningSessionRecord;
    nextTopic: CourseTopicProgressEntry | null;
  }> {
    const assessment = await this.deps.guidedRepo.getAssessmentById(assessmentId);
    if (!assessment) throw new HttpError(404, 'Guided assessment not found.');
    if (assessment.studentId !== studentId) {
      throw new HttpError(403, 'You do not have access to this assessment.');
    }

    const answerMap = new Map(input.answers.map((a) => [a.questionId, a]));
    let correctCount = 0;
    const weakConceptsSet = new Set<string>();
    const masteredConceptsSet = new Set<string>();

    for (const q of assessment.questions) {
      const ans = answerMap.get(q.id);
      let isCorrect = false;
      if (q.type === 'mcq') {
        isCorrect = Boolean(ans?.selectedOptionId && ans.selectedOptionId === q.correctOptionId);
      } else {
        const text = (ans?.textAnswer ?? '').toLowerCase();
        const kws = q.expectedKeywords ?? [];
        const hits = kws.filter((kw) => text.includes(kw.toLowerCase())).length;
        isCorrect = text.trim().length >= 10 && (kws.length === 0 || hits >= 1);
      }

      if (isCorrect) {
        correctCount += 1;
        masteredConceptsSet.add(q.conceptName);
      } else {
        weakConceptsSet.add(q.conceptName);
      }
    }

    const total = Math.max(1, assessment.questions.length);
    const scorePercent = Math.round((correctCount / total) * 100);
    const passed = scorePercent >= assessment.masteryThresholdPercent;
    const weakConcepts = Array.from(weakConceptsSet);
    const masteredConcepts = Array.from(masteredConceptsSet).filter((c) => !weakConceptsSet.has(c));
    const now = new Date().toISOString();

    const priorAttempts = await this.deps.guidedRepo.listAssessmentsBySession(
      studentId,
      assessment.sessionId,
    );
    const failedCount = priorAttempts.filter((a) => a.status === 'evaluated' && !a.passed).length;
    const prerequisiteReviewRecommended = !passed && failedCount >= 1;

    const revisionGuidance = !passed
      ? prerequisiteReviewRecommended
        ? `Repeated struggle detected on: ${weakConcepts.join(', ')}. Review prerequisite OOP/fundamentals first, inspect the Whiteboard diagram, and complete a fresh assessment.`
        : `Focus your targeted revision on: ${weakConcepts.join(', ')}. Re-read an alternate real-world explanation, view the Whiteboard diagram, and retake a fresh assessment.`
      : `Mastery achieved (${scorePercent}% >= ${assessment.masteryThresholdPercent}%). You are ready to advance to the next topic.`;

    const whiteboardDiagramPrompt = !passed
      ? `Draw a clear step-by-step diagram explaining ${weakConcepts.join(' & ')} for ${assessment.topicTitle}`
      : undefined;

    const evaluated = await this.deps.guidedRepo.updateAssessment({
      ...assessment,
      status: 'evaluated',
      scorePercent,
      passed,
      weakConcepts,
      masteredConcepts,
      prerequisiteReviewRecommended,
      revisionGuidance,
      whiteboardDiagramPrompt,
      evaluatedAt: now,
    });

    // Save attempt in existing AssessmentAttempt repository (preserves history)
    if (this.deps.assessmentRepo) {
      await this.deps.assessmentRepo.saveAttempt({
        assessmentId: evaluated.id,
        userId: studentId,
        courseId: evaluated.courseId,
        assessmentVersion: evaluated.attemptNumber,
        totalScore: correctCount,
        maxScore: total,
        percentage: scorePercent,
        evaluations: evaluated.questions.map((q) => {
          const isCorrect = !weakConceptsSet.has(q.conceptName);
          const ans = answerMap.get(q.id);
          return {
            questionId: q.id,
            questionVersion: evaluated.attemptNumber,
            conceptId: q.conceptName,
            conceptName: q.conceptName,
            difficulty: 'medium',
            type: q.type === 'mcq' ? 'mcq' : 'short_answer',
            rawAnswer: ans?.selectedOptionId ?? ans?.textAnswer ?? '',
            correct: isCorrect,
            score: isCorrect ? 1 : 0,
            maxScore: 1,
            feedback: q.explanation,
            reviewer: q.type === 'mcq' ? 'deterministic_engine' : 'rubric_engine',
            needsHumanReview: false,
            evidence: isCorrect ? 'Matched expected rubric' : 'Needs revision',
          };
        }),
        conceptBreakdown: evaluated.questions.map((q) => {
          const isCorrect = !weakConceptsSet.has(q.conceptName);
          return {
            conceptId: q.conceptName,
            conceptName: q.conceptName,
            score: isCorrect ? 1 : 0,
            maxScore: 1,
            level: isCorrect ? 'strength' : 'gap',
          };
        }),
        submittedAt: now,
      });
    }

    // Update adaptive learner memory (preserving previousScores & repeatedMistakes)
    if (this.deps.remedialRepo) {
      const existingProfile = await this.deps.remedialRepo.getProfile(studentId);
      const prevScores = existingProfile?.previousScores ?? [];
      const prevMistakes = [...(existingProfile?.repeatedMistakes ?? [])];
      for (const wc of weakConcepts) {
        const idx = prevMistakes.findIndex((m) => m.concept === wc);
        if (idx >= 0) {
          prevMistakes[idx] = {
            concept: wc,
            count: prevMistakes[idx]!.count + 1,
            lastMistake: now,
          };
        } else {
          prevMistakes.push({ concept: wc, count: 1, lastMistake: now });
        }
      }
      const nextMastered = Array.from(
        new Set([
          ...(existingProfile?.conceptsMastered ?? []),
          ...(passed ? masteredConcepts : []),
        ]),
      ).filter((c) => !weakConceptsSet.has(c));
      const nextRevision = passed
        ? (existingProfile?.conceptsRequiringRevision ?? []).filter(
            (c) => c !== assessment.topicTitle && !masteredConceptsSet.has(c),
          )
        : Array.from(
            new Set([...(existingProfile?.conceptsRequiringRevision ?? []), ...weakConcepts]),
          );

      await this.deps.remedialRepo.upsertProfile({
        studentId,
        conceptsMastered: nextMastered,
        conceptsRequiringRevision: nextRevision,
        workingLearningPreference:
          existingProfile?.workingLearningPreference ??
          'Step-by-step examples with Whiteboard visuals',
        preferenceNote: existingProfile?.preferenceNote ?? '',
        previousScores: [...prevScores, scorePercent],
        currentScorePercentage: scorePercent,
        performanceImprovementDelta:
          prevScores.length > 0 ? scorePercent - prevScores[prevScores.length - 1]! : 0,
        repeatedMistakes: prevMistakes,
        attemptsByConcept: {
          ...(existingProfile?.attemptsByConcept ?? {}),
          [assessment.topicTitle]:
            ((existingProfile?.attemptsByConcept ?? {})[assessment.topicTitle] ?? 0) + 1,
        },
        timeByConceptSeconds: existingProfile?.timeByConceptSeconds ?? {},
        updatedAt: now,
      });
    }

    // Update concept_mastery via existing MasteryService
    if (this.deps.masteryService) {
      await this.deps.masteryService.recordScoredEvidence(
        studentId,
        assessment.topicId,
        assessment.topicTitle,
        {
          sourceType: 'practice',
          sourceId: evaluated.id,
          score: correctCount,
          maxScore: total,
          summary: passed
            ? `Passed guided topic assessment (${scorePercent}%)`
            : `Needs revision on ${weakConcepts.join(', ')} (${scorePercent}%)`,
          recordedAt: now,
        },
      );
    }

    const nextTopicStatus: LearningPathStatus = !passed
      ? 'Revision Required'
      : scorePercent >= 85
        ? 'Mastered'
        : 'Completed';

    if (!passed) {
      for (const wc of weakConcepts) {
        await this.deps.guidedRepo.createRevisionSchedule({
          studentId,
          courseId: assessment.courseId,
          topicId: assessment.topicId,
          topicTitle: wc,
          reason: `Scored ${scorePercent}% (< ${assessment.masteryThresholdPercent}%) on attempt #${evaluated.attemptNumber}`,
          scheduledFor: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          status: 'pending',
        });
      }
    }

    const existingSession = await this.deps.guidedRepo.getSessionById(assessment.sessionId);
    const updatedSession = existingSession
      ? await this.deps.guidedRepo.updateSession({
          ...existingSession,
          status: nextTopicStatus,
          lastActiveAt: now,
        })
      : await this.deps.guidedRepo.createSession({
          studentId,
          courseId: assessment.courseId,
          courseTitle: assessment.courseId,
          topicId: assessment.topicId,
          topicTitle: assessment.topicTitle,
          currentTeachingSection: 'summary',
          completedSections: [...TEACHING_SECTIONS],
          status: nextTopicStatus,
          elapsedSeconds: 0,
          lastActiveAt: now,
        });

    const progress = await this.getOrInitCourseProgress(studentId, assessment.courseId);
    const updatedTopics = progress.topics.map((t) =>
      t.topicId === assessment.topicId
        ? {
            ...t,
            status: nextTopicStatus,
            lastAssessmentScore: scorePercent,
            attemptsCount: t.attemptsCount + 1,
            updatedAt: now,
          }
        : t,
    );
    const nextTopic =
      updatedTopics.find((t) => t.status !== 'Completed' && t.status !== 'Mastered') ?? null;

    const updatedProgress = await this.deps.guidedRepo.upsertCourseProgress({
      ...progress,
      currentTopicId: nextTopic?.topicId ?? progress.currentTopicId,
      overallPercent: computeOverallPercent(updatedTopics),
      topics: updatedTopics,
      updatedAt: now,
    });

    return {
      assessment: evaluated,
      courseProgress: updatedProgress,
      session: updatedSession,
      nextTopic,
    };
  }

  /**
   * Part 3: Provides Easy, Medium, and Difficult coding problems for programming courses
   * (or practical application exercises for non-programming courses).
   */
  async getCodingProblemsForSession(
    studentId: string,
    sessionId: string,
  ): Promise<GuidedCodingProblem[]> {
    const session = await this.deps.guidedRepo.getSessionById(sessionId);
    if (!session) throw new HttpError(404, 'Guided learning session not found.');
    if (session.studentId !== studentId) {
      throw new HttpError(403, 'You do not have access to this learning session.');
    }

    const combined = `${session.courseTitle} ${session.topicTitle}`.toLowerCase();
    const isJava =
      combined.includes('java') ||
      combined.includes('inheritance') ||
      combined.includes('polymorphism');
    const isProgramming =
      isJava ||
      combined.includes('javascript') ||
      combined.includes('typescript') ||
      combined.includes('react') ||
      combined.includes('node') ||
      combined.includes('python') ||
      combined.includes('mern') ||
      combined.includes('coding') ||
      combined.includes('api') ||
      combined.includes('mongo');

    if (!isProgramming) {
      return [
        {
          id: `${session.topicId}-app-easy`,
          difficulty: 'easy',
          title: `${session.topicTitle} — Practical Case Study`,
          prompt: `Outline a real-world scenario applying ${session.topicTitle} with clear inputs and expected outcomes.`,
          language: 'application',
          isProgrammingCourse: false,
          starterCode: 'Scenario:\nInputs:\nExpected Outcome:',
          testCases: [
            {
              id: 'tc-1',
              label: 'Scenario includes clear inputs and outcomes',
              input: 'Structured response',
              expectedOutput: 'Includes scenario, inputs, and outcome',
            },
          ],
          rubricKeywords: ['scenario', 'input', 'outcome'],
        },
      ];
    }

    if (isJava) {
      return [
        {
          id: `${session.topicId}-java-easy`,
          difficulty: 'easy',
          title: 'Easy: Subclass Inheritance (`Animal` → `Dog`)',
          prompt: 'Create a `Dog` class extending `Animal` and return `"Woof"` from `speak()`.',
          language: 'java',
          isProgrammingCourse: true,
          starterCode:
            'class Animal { String speak() { return "..."; } }\nclass Dog extends Animal {\n  @Override\n  String speak() { return "Woof"; }\n}',
          testCases: [
            {
              id: 'tc-1',
              label: 'Dog extends Animal',
              input: 'new Dog().speak()',
              expectedOutput: 'Woof',
            },
            {
              id: 'tc-2',
              label: 'Uses @Override annotation',
              input: '@Override check',
              expectedOutput: 'Valid method override',
            },
          ],
          rubricKeywords: ['extends', 'Animal', '@Override', 'Woof'],
        },
        {
          id: `${session.topicId}-java-medium`,
          difficulty: 'medium',
          title: 'Medium: Runtime Polymorphism Array Dispatch',
          prompt:
            'Implement `describeAll(Animal[] animals)` calling overridden `speak()` polymorphically across `Dog` and `Cat` instances.',
          language: 'java',
          isProgrammingCourse: true,
          starterCode: 'for (Animal a : animals) {\n  System.out.println(a.speak());\n}',
          testCases: [
            {
              id: 'tc-1',
              label: 'Iterates via Animal superclass reference',
              input: '[new Dog(), new Cat()]',
              expectedOutput: 'Polymorphic dispatch',
            },
          ],
          rubricKeywords: ['Animal', 'speak()', 'for'],
        },
        {
          id: `${session.topicId}-java-difficult`,
          difficulty: 'difficult',
          title: 'Difficult: Abstract Base + `super()` Constructor Chaining',
          prompt:
            'Design an abstract `Shape` with `area()`, extend it in `Rectangle` using `super(name)`, and compute area.',
          language: 'java',
          isProgrammingCourse: true,
          starterCode:
            'abstract class Shape { String name; Shape(String n) { this.name = n; } abstract double area(); }\nclass Rectangle extends Shape {\n  double w, h;\n  Rectangle(double w, double h) { super("Rectangle"); this.w = w; this.h = h; }\n  @Override double area() { return w * h; }\n}',
          testCases: [
            {
              id: 'tc-1',
              label: 'Calls super(...) and overrides area()',
              input: 'new Rectangle(4, 5).area()',
              expectedOutput: '20',
            },
          ],
          rubricKeywords: ['abstract', 'extends', 'super(', '@Override', 'area'],
        },
      ];
    }

    return [
      {
        id: `${session.topicId}-js-easy`,
        difficulty: 'easy',
        title: `Easy: ${session.topicTitle} Validator`,
        prompt: `Write a function \`solve(input)\` that returns \`true\` when \`input\` is a non-empty string, otherwise \`false\`.`,
        language: 'javascript',
        isProgrammingCourse: true,
        starterCode:
          'function solve(input) {\n  return typeof input === "string" && input.trim().length > 0;\n}',
        testCases: [
          { id: 'tc-1', label: 'Non-empty string', input: '"focusly"', expectedOutput: 'true' },
          { id: 'tc-2', label: 'Empty string', input: '"   "', expectedOutput: 'false' },
        ],
        rubricKeywords: ['function solve', 'return'],
      },
      {
        id: `${session.topicId}-js-medium`,
        difficulty: 'medium',
        title: `Medium: ${session.topicTitle} Aggregator`,
        prompt:
          'Write `solve(items)` that takes an array of numbers and returns the sum of numbers >= 50.',
        language: 'javascript',
        isProgrammingCourse: true,
        starterCode:
          'function solve(items) {\n  return items.filter((n) => n >= 50).reduce((a, b) => a + b, 0);\n}',
        testCases: [
          { id: 'tc-1', label: 'Filters >= 50', input: '[20, 60, 80]', expectedOutput: '140' },
          { id: 'tc-2', label: 'None >= 50', input: '[10, 20]', expectedOutput: '0' },
        ],
        rubricKeywords: ['function solve', 'filter', 'reduce'],
      },
      {
        id: `${session.topicId}-js-difficult`,
        difficulty: 'difficult',
        title: `Difficult: ${session.topicTitle} Deduplicator`,
        prompt:
          'Write `solve(records)` that deduplicates an array of strings preserving first-seen order.',
        language: 'javascript',
        isProgrammingCourse: true,
        starterCode: 'function solve(records) {\n  return Array.from(new Set(records));\n}',
        testCases: [
          {
            id: 'tc-1',
            label: 'Preserves order without duplicates',
            input: '["a", "b", "a", "c"]',
            expectedOutput: '["a","b","c"]',
          },
        ],
        rubricKeywords: ['function solve', 'Set'],
      },
    ];
  }

  /**
   * Evaluates code safely (isolated Node VM with timeout for JS, deterministic test-case
   * & rubric checks for Java/application) and persists coding_performance in MongoDB.
   */
  async evaluateCodingSubmission(
    studentId: string,
    sessionId: string,
    input: RunGuidedCodeInput,
  ): Promise<{
    evaluation: GuidedCodeEvaluationResult;
    codingPerformance: CodingPerformanceSummary;
  }> {
    const problems = await this.getCodingProblemsForSession(studentId, sessionId);
    const problem = problems.find((p) => p.id === input.problemId);
    if (!problem) {
      throw new HttpError(404, 'Coding problem not found for this session.');
    }

    const session = await this.deps.guidedRepo.getSessionById(sessionId);
    const testResults: GuidedCodeEvaluationResult['testResults'] = [];

    if (problem.language === 'javascript') {
      for (const tc of problem.testCases) {
        try {
          const context = vm.createContext({ result: undefined });
          const script = new vm.Script(`${input.code}\n;result = solve(${tc.input});`);
          script.runInContext(context, { timeout: 500 });
          const actual =
            typeof context.result === 'object'
              ? JSON.stringify(context.result)
              : String(context.result);
          testResults.push({
            id: tc.id,
            label: tc.label,
            passed: actual === tc.expectedOutput,
            actualOutput: actual,
            expectedOutput: tc.expectedOutput,
          });
        } catch (err) {
          testResults.push({
            id: tc.id,
            label: tc.label,
            passed: false,
            actualOutput: err instanceof Error ? err.message : 'Execution error',
            expectedOutput: tc.expectedOutput,
          });
        }
      }
    } else {
      const normalized = input.code.toLowerCase();
      for (const tc of problem.testCases) {
        const matchedKeywords = problem.rubricKeywords.filter((kw) =>
          normalized.includes(kw.toLowerCase()),
        );
        const passed =
          matchedKeywords.length >= Math.max(1, Math.ceil(problem.rubricKeywords.length * 0.6));
        testResults.push({
          id: tc.id,
          label: tc.label,
          passed,
          actualOutput: passed
            ? `Matched ${matchedKeywords.length}/${problem.rubricKeywords.length} criteria`
            : `Missing expected constructs (${problem.rubricKeywords.filter((kw) => !normalized.includes(kw.toLowerCase())).join(', ')})`,
          expectedOutput: tc.expectedOutput,
        });
      }
    }

    const passedCount = testResults.filter((r) => r.passed).length;
    const totalCount = Math.max(1, testResults.length);
    const scorePercent = Math.round((passedCount / totalCount) * 100);
    const passed = passedCount === totalCount;

    const existingPerf = await this.deps.guidedRepo.getCodingPerformance(studentId);
    const topicLabel = session?.topicTitle ?? problem.title;
    const updatedPerf = await this.deps.guidedRepo.upsertCodingPerformance({
      studentId,
      totalSolved: (existingPerf?.totalSolved ?? 0) + (passed ? 1 : 0),
      streakDays: Math.max(1, existingPerf?.streakDays ?? 0),
      platformCounts: existingPerf?.platformCounts ?? {
        leetcode: 0,
        codechef: 0,
        hackerrank: 0,
      },
      recentTopics: Array.from(new Set([topicLabel, ...(existingPerf?.recentTopics ?? [])])).slice(
        0,
        10,
      ),
      updatedAt: new Date().toISOString(),
    });

    return {
      evaluation: {
        problemId: problem.id,
        difficulty: problem.difficulty,
        passedCount,
        totalCount,
        scorePercent,
        passed,
        testResults,
        feedback: passed
          ? 'All test cases passed! Coding performance saved to your learner memory.'
          : 'Some test cases failed. Review the expected output and try again.',
        executedAt: new Date().toISOString(),
      },
      codingPerformance: updatedPerf,
    };
  }
}
