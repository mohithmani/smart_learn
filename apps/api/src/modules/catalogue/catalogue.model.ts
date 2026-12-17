import { PUBLISHING_STATES, type PublishingState } from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface CourseDocument extends Document {
  title: string;
  slug: string;
  summary: string;
  streamId: string | null;
  specializationId: string | null;
  isStandalone: boolean;
  durationHours: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  skills: string[];
  qualifications: string[];
  prerequisites: string[];
  concepts: Array<{ id: string; name: string }>;
  modules: Array<{
    id: string;
    title: string;
    lessons: Array<{ id: string; title: string; durationMinutes: number; conceptIds: string[] }>;
  }>;
  publishingState: PublishingState;
  region: string;
  currency: string;
  estimatedCost: number;
  source: string;
  lastReviewedAt: string;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<CourseDocument>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    summary: { type: String, required: true },
    streamId: { type: String, default: null, index: true },
    specializationId: { type: String, default: null },
    isStandalone: { type: Boolean, default: true },
    durationHours: { type: Number, default: 8 },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    skills: { type: [String], default: [] },
    qualifications: { type: [String], default: [] },
    prerequisites: { type: [String], default: [] },
    concepts: { type: [{ id: String, name: String }], default: [] },
    modules: { type: Schema.Types.Mixed, default: [] },
    publishingState: { type: String, enum: PUBLISHING_STATES, default: 'draft', index: true },
    region: { type: String, default: 'Global' },
    currency: { type: String, default: 'USD' },
    estimatedCost: { type: Number, default: 0 },
    source: { type: String, default: 'FOCUSLY Curriculum Team' },
    lastReviewedAt: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true },
);

export const CourseModel: mongoose.Model<CourseDocument> =
  (mongoose.models.Course as mongoose.Model<CourseDocument> | undefined) ??
  mongoose.model<CourseDocument>('Course', courseSchema, 'courses');

export interface EnrolmentDocument extends Document {
  userId: string;
  courseId: string;
  status: 'active' | 'completed';
  enrolledAt: Date;
}

const enrolmentSchema = new Schema<EnrolmentDocument>(
  {
    userId: { type: String, required: true },
    courseId: { type: String, required: true },
    status: { type: String, enum: ['active', 'completed'], default: 'active' },
    enrolledAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
enrolmentSchema.index({ userId: 1, enrolledAt: -1 });
enrolmentSchema.index({ courseId: 1, status: 1 });
enrolmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });

export const EnrolmentModel: mongoose.Model<EnrolmentDocument> =
  (mongoose.models.Enrolment as mongoose.Model<EnrolmentDocument> | undefined) ??
  mongoose.model<EnrolmentDocument>('Enrolment', enrolmentSchema, 'enrolments');

export interface AuditLogDocument extends Document {
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, unknown>;
  createdAt: Date;
}

const auditLogSchema = new Schema<AuditLogDocument>(
  {
    actorId: { type: String, required: true, index: true },
    action: { type: String, required: true },
    targetType: { type: String, required: true },
    targetId: { type: String, required: true },
    details: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditLogSchema.index({ actorId: 1, createdAt: -1 });

export const AuditLogModel: mongoose.Model<AuditLogDocument> =
  (mongoose.models.AuditLog as mongoose.Model<AuditLogDocument> | undefined) ??
  mongoose.model<AuditLogDocument>('AuditLog', auditLogSchema, 'auditLogs');
