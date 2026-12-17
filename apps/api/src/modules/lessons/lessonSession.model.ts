import mongoose, { Schema, type Document } from 'mongoose';

export interface LessonSessionDocument extends Document {
  userId: string;
  lessonId: string;
  courseId: string;
  title: string;
  objectives: string[];
  explanation: string;
  examples: Schema.Types.Mixed;
  checkpoints: Schema.Types.Mixed;
  recap: string;
  whiteboard: Schema.Types.Mixed;
  snapshots: Schema.Types.Mixed;
  annotations: Schema.Types.Mixed;
  status: 'active' | 'completed';
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const lessonSessionSchema = new Schema<LessonSessionDocument>(
  {
    userId: { type: String, required: true },
    lessonId: { type: String, required: true },
    courseId: { type: String, required: true },
    title: { type: String, required: true },
    objectives: { type: [String], default: [] },
    explanation: { type: String, required: true },
    examples: { type: Schema.Types.Mixed, default: [] },
    checkpoints: { type: Schema.Types.Mixed, default: [] },
    recap: { type: String, required: true },
    whiteboard: { type: Schema.Types.Mixed, required: true },
    snapshots: { type: Schema.Types.Mixed, default: [] },
    annotations: { type: Schema.Types.Mixed, default: [] },
    status: { type: String, enum: ['active', 'completed'], default: 'active' },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      index: { expires: 0 },
    },
  },
  { timestamps: true },
);

lessonSessionSchema.index({ userId: 1, createdAt: -1 });

export const LessonSessionModel: mongoose.Model<LessonSessionDocument> =
  (mongoose.models.LessonSession as mongoose.Model<LessonSessionDocument> | undefined) ??
  mongoose.model<LessonSessionDocument>('LessonSession', lessonSessionSchema, 'lessonSessions');
