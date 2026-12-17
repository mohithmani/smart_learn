import {
  CONCEPT_UNDERSTANDING_LEVELS,
  LEARNING_TODO_PRIORITIES,
  LEARNING_TODO_STATUSES,
  type ConceptUnderstandingLevel,
  type LearningTodoPriority,
  type LearningTodoStatus,
} from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface LearningTodoDocument extends Document {
  taskId: string;
  studentId: string;
  sourceAssessmentId: string;
  lessonTitle: string;
  topicName: string;
  title: string;
  reason: string;
  currentUnderstandingLevel: ConceptUnderstandingLevel;
  priority: LearningTodoPriority;
  recommendedTeachingApproach: string;
  status: LearningTodoStatus;
  previousExplanationsUsed: string[];
  attempts: number;
  createdAt: Date;
  updatedAt: Date;
}

const learningTodoSchema = new Schema<LearningTodoDocument>(
  {
    taskId: { type: String, required: true, unique: true, index: true },
    studentId: { type: String, required: true, index: true },
    sourceAssessmentId: { type: String, required: true },
    lessonTitle: { type: String, required: true },
    topicName: { type: String, required: true },
    title: { type: String, required: true },
    reason: { type: String, required: true },
    currentUnderstandingLevel: {
      type: String,
      enum: CONCEPT_UNDERSTANDING_LEVELS,
      required: true,
    },
    priority: { type: String, enum: LEARNING_TODO_PRIORITIES, required: true },
    recommendedTeachingApproach: { type: String, required: true },
    status: { type: String, enum: LEARNING_TODO_STATUSES, default: 'pending' },
    previousExplanationsUsed: { type: [String], default: [] },
    attempts: { type: Number, default: 0 },
  },
  { timestamps: true },
);
learningTodoSchema.index({ studentId: 1, topicName: 1 }, { unique: true });

export const LearningTodoModel: mongoose.Model<LearningTodoDocument> =
  (mongoose.models.LearningTodo as mongoose.Model<LearningTodoDocument> | undefined) ??
  mongoose.model<LearningTodoDocument>('LearningTodo', learningTodoSchema, 'learningTodos');

export interface StudentAdaptiveProfileDocument extends Document {
  studentId: string;
  conceptsMastered: string[];
  conceptsRequiringRevision: string[];
  previousScores: number[];
  currentScorePercentage: number;
  performanceImprovementDelta: number;
  repeatedMistakes: Array<{ concept: string; count: number; lastMistake: string }>;
  attemptsByConcept: Record<string, number>;
  timeByConceptSeconds: Record<string, number>;
  workingLearningPreference: string;
  preferenceNote: string;
  updatedAt: Date;
}

const adaptiveProfileSchema = new Schema<StudentAdaptiveProfileDocument>(
  {
    studentId: { type: String, required: true, unique: true, index: true },
    conceptsMastered: { type: [String], default: [] },
    conceptsRequiringRevision: { type: [String], default: [] },
    previousScores: { type: [Number], default: [] },
    currentScorePercentage: { type: Number, default: 0 },
    performanceImprovementDelta: { type: Number, default: 0 },
    repeatedMistakes: { type: Schema.Types.Mixed, default: [] },
    attemptsByConcept: { type: Schema.Types.Mixed, default: {} },
    timeByConceptSeconds: { type: Schema.Types.Mixed, default: {} },
    workingLearningPreference: { type: String, default: 'step-by-step with real-world analogies' },
    preferenceNote: {
      type: String,
      default: 'Working preference inferred from performance; editable anytime by the student.',
    },
  },
  { timestamps: true },
);

export const StudentAdaptiveProfileModel: mongoose.Model<StudentAdaptiveProfileDocument> =
  (mongoose.models.StudentAdaptiveProfile as
    mongoose.Model<StudentAdaptiveProfileDocument> | undefined) ??
  mongoose.model<StudentAdaptiveProfileDocument>(
    'StudentAdaptiveProfile',
    adaptiveProfileSchema,
    'studentAdaptiveProfiles',
  );
