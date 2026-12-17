import { z } from 'zod';

export const LEARNING_PATH_STATUSES = [
  'Scheduled',
  'Not Started',
  'In Progress',
  'Teaching Completed',
  'Assessment Pending',
  'Revision Required',
  'Completed',
  'Mastered',
] as const;

export type LearningPathStatus = (typeof LEARNING_PATH_STATUSES)[number];

export const TEACHING_SECTIONS = [
  'concept_overview',
  'visual_examples',
  'practice_check',
  'summary',
] as const;

export type TeachingSectionId = (typeof TEACHING_SECTIONS)[number];

export interface CourseTopicProgressEntry {
  topicId: string;
  topicTitle: string;
  status: LearningPathStatus;
  completedSections: TeachingSectionId[];
  lastAssessmentScore?: number;
  attemptsCount: number;
  revisionDueAt?: string;
  updatedAt: string;
}

export interface CourseProgressRecord {
  studentId: string;
  courseId: string;
  courseTitle: string;
  enrolledAt: string;
  currentTopicId: string | null;
  overallPercent: number;
  topics: CourseTopicProgressEntry[];
  updatedAt: string;
}

export interface GuidedLearningSessionRecord {
  id: string;
  studentId: string;
  courseId: string;
  courseTitle: string;
  topicId: string;
  topicTitle: string;
  currentTeachingSection: TeachingSectionId;
  completedSections: TeachingSectionId[];
  status: LearningPathStatus;
  elapsedSeconds: number;
  lastActiveAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface RevisionScheduleRecord {
  id: string;
  studentId: string;
  courseId: string;
  topicId: string;
  topicTitle: string;
  reason: string;
  scheduledFor: string;
  status: 'pending' | 'completed' | 'skipped';
  completedAt?: string;
  createdAt: string;
}

export interface CodingPerformanceSummary {
  studentId: string;
  totalSolved: number;
  streakDays: number;
  platformCounts: {
    leetcode: number;
    codechef: number;
    hackerrank: number;
  };
  recentTopics: string[];
  updatedAt: string;
}

export interface LearnerMemorySnapshot {
  studentId: string;
  learnerProfile: {
    fullName?: string;
    educationLevel?: string;
    targetCareerPathway?: string;
    weeklyStudyHours?: number;
    workingLearningPreference?: string;
  } | null;
  courseProgress: CourseProgressRecord[];
  conceptMastery: Array<{
    courseId: string;
    conceptId: string;
    conceptName: string;
    masteryScore: number;
    status: string;
  }>;
  weakConcepts: string[];
  masteredConcepts: string[];
  recentAssessments: Array<{
    assessmentId: string;
    courseId: string;
    scorePercent: number;
    submittedAt: string;
  }>;
  revisionSchedules: RevisionScheduleRecord[];
  recentSessions: GuidedLearningSessionRecord[];
  codingPerformance: CodingPerformanceSummary;
}

export const startGuidedLearningSchema = z.object({
  courseId: z.string().trim().min(1),
  topicId: z.string().trim().min(1).optional(),
});

export type StartGuidedLearningInput = z.infer<typeof startGuidedLearningSchema>;

export const updateGuidedSessionSchema = z.object({
  currentTeachingSection: z.enum(TEACHING_SECTIONS).optional(),
  completedSection: z.enum(TEACHING_SECTIONS).optional(),
  status: z.enum(LEARNING_PATH_STATUSES).optional(),
  elapsedSecondsDelta: z.number().int().min(0).max(7200).optional(),
  revisionReason: z.string().trim().max(300).optional(),
});

export type UpdateGuidedSessionInput = z.infer<typeof updateGuidedSessionSchema>;

export const GUIDED_ASSESSMENT_CATEGORIES = ['conceptual', 'application', 'practical'] as const;
export type GuidedAssessmentCategory = (typeof GUIDED_ASSESSMENT_CATEGORIES)[number];

export interface GuidedAssessmentQuestion {
  id: string;
  category: GuidedAssessmentCategory;
  conceptName: string;
  type: 'mcq' | 'short_answer';
  prompt: string;
  options?: Array<{ id: string; text: string }>;
  correctOptionId?: string;
  expectedKeywords?: string[];
  explanation: string;
}

export interface GuidedTopicAssessment {
  id: string;
  sessionId: string;
  studentId: string;
  courseId: string;
  topicId: string;
  topicTitle: string;
  attemptNumber: number;
  masteryThresholdPercent: number;
  questions: GuidedAssessmentQuestion[];
  status: 'pending' | 'evaluated';
  scorePercent?: number;
  passed?: boolean;
  weakConcepts: string[];
  masteredConcepts: string[];
  prerequisiteReviewRecommended?: boolean;
  revisionGuidance?: string;
  whiteboardDiagramPrompt?: string;
  createdAt: string;
  evaluatedAt?: string;
}

export const submitGuidedAssessmentSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedOptionId: z.string().optional(),
        textAnswer: z.string().max(4000).optional(),
      }),
    )
    .min(1),
});

export type SubmitGuidedAssessmentInput = z.infer<typeof submitGuidedAssessmentSchema>;

export const GUIDED_CODING_DIFFICULTIES = ['easy', 'medium', 'difficult'] as const;
export type GuidedCodingDifficulty = (typeof GUIDED_CODING_DIFFICULTIES)[number];

export interface GuidedCodingTestCase {
  id: string;
  label: string;
  input: string;
  expectedOutput: string;
}

export interface GuidedCodingProblem {
  id: string;
  difficulty: GuidedCodingDifficulty;
  title: string;
  prompt: string;
  language: 'javascript' | 'java' | 'application';
  isProgrammingCourse: boolean;
  starterCode: string;
  testCases: GuidedCodingTestCase[];
  rubricKeywords: string[];
}

export const runGuidedCodeSchema = z.object({
  problemId: z.string().min(1),
  code: z.string().min(1).max(20000),
  language: z.enum(['javascript', 'java', 'application']).default('javascript'),
});

export type RunGuidedCodeInput = z.infer<typeof runGuidedCodeSchema>;

export interface GuidedCodeEvaluationResult {
  problemId: string;
  difficulty: GuidedCodingDifficulty;
  passedCount: number;
  totalCount: number;
  scorePercent: number;
  passed: boolean;
  testResults: Array<{
    id: string;
    label: string;
    passed: boolean;
    actualOutput: string;
    expectedOutput: string;
  }>;
  feedback: string;
  executedAt: string;
}
