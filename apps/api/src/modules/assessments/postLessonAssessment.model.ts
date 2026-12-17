import type {
  ConceptPerformanceResult,
  PostLessonAnswerInput,
  PostLessonQuestion,
  PostLessonQuestionEvaluation,
  PostLessonScores,
} from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface PostLessonAssessmentDocument extends Document {
  assessmentId: string;
  studentId: string;
  sessionId: string;
  lessonId: string;
  lessonTitle: string;
  conceptsCovered: string[];
  questions: PostLessonQuestion[];
  status: 'ready' | 'submitted';
  answers?: PostLessonAnswerInput[];
  totalTimeSeconds?: number;
  scores?: PostLessonScores;
  evaluations?: PostLessonQuestionEvaluation[];
  conceptPerformance?: ConceptPerformanceResult[];
  strengths?: string[];
  weakAreas?: string[];
  timeAnalysis?: string;
  assessedAt?: string;
  createdAt: Date;
}

const postLessonAssessmentSchema = new Schema<PostLessonAssessmentDocument>(
  {
    assessmentId: { type: String, required: true, unique: true, index: true },
    studentId: { type: String, required: true, index: true },
    sessionId: { type: String, required: true, index: true },
    lessonId: { type: String, required: true },
    lessonTitle: { type: String, required: true },
    conceptsCovered: { type: [String], default: [] },
    questions: { type: Schema.Types.Mixed, required: true },
    status: { type: String, enum: ['ready', 'submitted'], default: 'ready' },
    answers: { type: Schema.Types.Mixed, default: undefined },
    totalTimeSeconds: { type: Number, default: undefined },
    scores: { type: Schema.Types.Mixed, default: undefined },
    evaluations: { type: Schema.Types.Mixed, default: undefined },
    conceptPerformance: { type: Schema.Types.Mixed, default: undefined },
    strengths: { type: [String], default: undefined },
    weakAreas: { type: [String], default: undefined },
    timeAnalysis: { type: String, default: undefined },
    assessedAt: { type: String, default: undefined },
  },
  { timestamps: true },
);

postLessonAssessmentSchema.index({ studentId: 1, createdAt: -1 });

export const PostLessonAssessmentModel: mongoose.Model<PostLessonAssessmentDocument> =
  (mongoose.models.PostLessonAssessment as
    mongoose.Model<PostLessonAssessmentDocument> | undefined) ??
  mongoose.model<PostLessonAssessmentDocument>(
    'PostLessonAssessment',
    postLessonAssessmentSchema,
    'postLessonAssessments',
  );
