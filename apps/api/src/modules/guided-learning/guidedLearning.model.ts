import { LEARNING_PATH_STATUSES, TEACHING_SECTIONS } from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface CourseTopicProgressSubdoc {
  topicId: string;
  topicTitle: string;
  status: (typeof LEARNING_PATH_STATUSES)[number];
  completedSections: (typeof TEACHING_SECTIONS)[number][];
  lastAssessmentScore?: number;
  attemptsCount: number;
  revisionDueAt?: Date;
  updatedAt: Date;
}

export interface CourseProgressDocument extends Document {
  studentId: string;
  courseId: string;
  courseTitle: string;
  enrolledAt: Date;
  currentTopicId: string | null;
  overallPercent: number;
  topics: CourseTopicProgressSubdoc[];
  createdAt: Date;
  updatedAt: Date;
}

const topicProgressSubSchema = new Schema<CourseTopicProgressSubdoc>(
  {
    topicId: { type: String, required: true },
    topicTitle: { type: String, required: true },
    status: { type: String, enum: LEARNING_PATH_STATUSES, default: 'Not Started' },
    completedSections: { type: [String], enum: TEACHING_SECTIONS, default: [] },
    lastAssessmentScore: { type: Number },
    attemptsCount: { type: Number, default: 0 },
    revisionDueAt: { type: Date },
    updatedAt: { type: Date, default: () => new Date() },
  },
  { _id: false },
);

const courseProgressSchema = new Schema<CourseProgressDocument>(
  {
    studentId: { type: String, required: true, index: true },
    courseId: { type: String, required: true },
    courseTitle: { type: String, required: true },
    enrolledAt: { type: Date, default: () => new Date() },
    currentTopicId: { type: String, default: null },
    overallPercent: { type: Number, default: 0, min: 0, max: 100 },
    topics: { type: [topicProgressSubSchema], default: [] },
  },
  { timestamps: true },
);

courseProgressSchema.index({ studentId: 1, courseId: 1 }, { unique: true });

export const CourseProgressModel: mongoose.Model<CourseProgressDocument> =
  (mongoose.models.CourseProgress as mongoose.Model<CourseProgressDocument> | undefined) ??
  mongoose.model<CourseProgressDocument>('CourseProgress', courseProgressSchema, 'course_progress');

export interface GuidedLearningSessionDocument extends Document {
  studentId: string;
  courseId: string;
  courseTitle: string;
  topicId: string;
  topicTitle: string;
  currentTeachingSection: (typeof TEACHING_SECTIONS)[number];
  completedSections: (typeof TEACHING_SECTIONS)[number][];
  status: (typeof LEARNING_PATH_STATUSES)[number];
  elapsedSeconds: number;
  lastActiveAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const guidedLearningSessionSchema = new Schema<GuidedLearningSessionDocument>(
  {
    studentId: { type: String, required: true, index: true },
    courseId: { type: String, required: true },
    courseTitle: { type: String, required: true },
    topicId: { type: String, required: true },
    topicTitle: { type: String, required: true },
    currentTeachingSection: {
      type: String,
      enum: TEACHING_SECTIONS,
      default: 'concept_overview',
    },
    completedSections: { type: [String], enum: TEACHING_SECTIONS, default: [] },
    status: { type: String, enum: LEARNING_PATH_STATUSES, default: 'In Progress' },
    elapsedSeconds: { type: Number, default: 0, min: 0 },
    lastActiveAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true },
);

guidedLearningSessionSchema.index({ studentId: 1, courseId: 1, lastActiveAt: -1 });

export const GuidedLearningSessionModel: mongoose.Model<GuidedLearningSessionDocument> =
  (mongoose.models.GuidedLearningSession as
    mongoose.Model<GuidedLearningSessionDocument> | undefined) ??
  mongoose.model<GuidedLearningSessionDocument>(
    'GuidedLearningSession',
    guidedLearningSessionSchema,
    'learning_sessions',
  );

export interface RevisionScheduleDocument extends Document {
  studentId: string;
  courseId: string;
  topicId: string;
  topicTitle: string;
  reason: string;
  scheduledFor: Date;
  status: 'pending' | 'completed' | 'skipped';
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const revisionScheduleSchema = new Schema<RevisionScheduleDocument>(
  {
    studentId: { type: String, required: true, index: true },
    courseId: { type: String, required: true },
    topicId: { type: String, required: true },
    topicTitle: { type: String, required: true },
    reason: { type: String, required: true },
    scheduledFor: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'completed', 'skipped'], default: 'pending' },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

revisionScheduleSchema.index({ studentId: 1, courseId: 1, scheduledFor: 1 });

export const RevisionScheduleModel: mongoose.Model<RevisionScheduleDocument> =
  (mongoose.models.RevisionSchedule as mongoose.Model<RevisionScheduleDocument> | undefined) ??
  mongoose.model<RevisionScheduleDocument>(
    'RevisionSchedule',
    revisionScheduleSchema,
    'revision_schedules',
  );

export interface CodingPerformanceDocument extends Document {
  studentId: string;
  totalSolved: number;
  streakDays: number;
  platformCounts: {
    leetcode: number;
    codechef: number;
    hackerrank: number;
  };
  recentTopics: string[];
  createdAt: Date;
  updatedAt: Date;
}

const codingPerformanceSchema = new Schema<CodingPerformanceDocument>(
  {
    studentId: { type: String, required: true, unique: true },
    totalSolved: { type: Number, default: 0, min: 0 },
    streakDays: { type: Number, default: 0, min: 0 },
    platformCounts: {
      leetcode: { type: Number, default: 0 },
      codechef: { type: Number, default: 0 },
      hackerrank: { type: Number, default: 0 },
    },
    recentTopics: { type: [String], default: [] },
  },
  { timestamps: true },
);

export const CodingPerformanceModel: mongoose.Model<CodingPerformanceDocument> =
  (mongoose.models.CodingPerformance as mongoose.Model<CodingPerformanceDocument> | undefined) ??
  mongoose.model<CodingPerformanceDocument>(
    'CodingPerformance',
    codingPerformanceSchema,
    'coding_performance',
  );

export interface GuidedTopicAssessmentDocument extends Document {
  sessionId: string;
  studentId: string;
  courseId: string;
  topicId: string;
  topicTitle: string;
  attemptNumber: number;
  masteryThresholdPercent: number;
  questions: Schema.Types.Mixed;
  status: 'pending' | 'evaluated';
  scorePercent?: number;
  passed?: boolean;
  weakConcepts: string[];
  masteredConcepts: string[];
  prerequisiteReviewRecommended?: boolean;
  revisionGuidance?: string;
  whiteboardDiagramPrompt?: string;
  evaluatedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const guidedTopicAssessmentSchema = new Schema<GuidedTopicAssessmentDocument>(
  {
    sessionId: { type: String, required: true, index: true },
    studentId: { type: String, required: true, index: true },
    courseId: { type: String, required: true },
    topicId: { type: String, required: true },
    topicTitle: { type: String, required: true },
    attemptNumber: { type: Number, required: true, min: 1 },
    masteryThresholdPercent: { type: Number, required: true, default: 70 },
    questions: { type: Schema.Types.Mixed, default: [] },
    status: { type: String, enum: ['pending', 'evaluated'], default: 'pending' },
    scorePercent: { type: Number },
    passed: { type: Boolean },
    weakConcepts: { type: [String], default: [] },
    masteredConcepts: { type: [String], default: [] },
    prerequisiteReviewRecommended: { type: Boolean, default: false },
    revisionGuidance: { type: String },
    whiteboardDiagramPrompt: { type: String },
    evaluatedAt: { type: Date },
  },
  { timestamps: true },
);

guidedTopicAssessmentSchema.index({ studentId: 1, sessionId: 1, attemptNumber: 1 });

export const GuidedTopicAssessmentModel: mongoose.Model<GuidedTopicAssessmentDocument> =
  (mongoose.models.GuidedTopicAssessment as
    mongoose.Model<GuidedTopicAssessmentDocument> | undefined) ??
  mongoose.model<GuidedTopicAssessmentDocument>(
    'GuidedTopicAssessment',
    guidedTopicAssessmentSchema,
    'guided_topic_assessments',
  );
