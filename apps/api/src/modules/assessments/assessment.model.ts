import {
  QUESTION_DIFFICULTIES,
  QUESTION_TYPES,
  type QuestionDifficulty,
  type QuestionType,
} from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface QuestionDocument extends Document {
  courseId: string;
  conceptId: string;
  conceptName: string;
  version: number;
  difficulty: QuestionDifficulty;
  type: QuestionType;
  prompt: string;
  options?: Array<{ id: string; text: string }>;
  correctOptionId?: string;
  rubric?: {
    maxPoints: number;
    criteria: Array<{ id: string; label: string; keywords: string[]; maxPoints: number }>;
  };
  explanation: string;
  createdAt: Date;
}

const questionSchema = new Schema<QuestionDocument>(
  {
    courseId: { type: String, required: true, index: true },
    conceptId: { type: String, required: true, index: true },
    conceptName: { type: String, required: true },
    version: { type: Number, default: 1 },
    difficulty: { type: String, enum: QUESTION_DIFFICULTIES, required: true },
    type: { type: String, enum: QUESTION_TYPES, required: true },
    prompt: { type: String, required: true },
    options: { type: [{ id: String, text: String }], default: undefined },
    correctOptionId: { type: String, default: undefined },
    rubric: { type: Schema.Types.Mixed, default: undefined },
    explanation: { type: String, required: true },
  },
  { timestamps: true },
);

export const QuestionModel: mongoose.Model<QuestionDocument> =
  (mongoose.models.Question as mongoose.Model<QuestionDocument> | undefined) ??
  mongoose.model<QuestionDocument>('Question', questionSchema, 'questions');

export interface AssessmentAttemptDocument extends Document {
  assessmentId: string;
  userId: string;
  courseId: string;
  assessmentVersion: number;
  totalScore: number;
  maxScore: number;
  percentage: number;
  evaluations: Schema.Types.Mixed;
  conceptBreakdown: Schema.Types.Mixed;
  createdAt: Date;
}

const attemptSchema = new Schema<AssessmentAttemptDocument>(
  {
    assessmentId: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    courseId: { type: String, required: true },
    assessmentVersion: { type: Number, default: 1 },
    totalScore: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    percentage: { type: Number, required: true },
    evaluations: { type: Schema.Types.Mixed, required: true },
    conceptBreakdown: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);
attemptSchema.index({ userId: 1, createdAt: -1 });
attemptSchema.index({ courseId: 1, userId: 1 });

export const AssessmentAttemptModel: mongoose.Model<AssessmentAttemptDocument> =
  (mongoose.models.AssessmentAttempt as mongoose.Model<AssessmentAttemptDocument> | undefined) ??
  mongoose.model<AssessmentAttemptDocument>(
    'AssessmentAttempt',
    attemptSchema,
    'assessmentAttempts',
  );
