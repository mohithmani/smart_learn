import { SUBMISSION_MODES, type SubmissionMode } from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface SubmissionDocument extends Document {
  userId: string;
  projectId: string;
  courseId: string;
  conceptId: string;
  mode: SubmissionMode;
  content: string;
  score: number;
  maxScore: number;
  status: 'evaluated' | 'appeal_requested' | 'reviewed';
  feedback: string;
  evidence: string;
  appealReason?: string;
  reviewerId?: string;
  submittedAt: Date;
  evaluatedAt: Date;
}

const submissionSchema = new Schema<SubmissionDocument>(
  {
    userId: { type: String, required: true },
    projectId: { type: String, required: true },
    courseId: { type: String, required: true },
    conceptId: { type: String, required: true },
    mode: { type: String, enum: SUBMISSION_MODES, required: true },
    content: { type: String, required: true },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    status: {
      type: String,
      enum: ['evaluated', 'appeal_requested', 'reviewed'],
      default: 'evaluated',
    },
    feedback: { type: String, required: true },
    evidence: { type: String, required: true },
    appealReason: { type: String, default: undefined },
    reviewerId: { type: String, default: undefined },
    submittedAt: { type: Date, default: Date.now },
    evaluatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

submissionSchema.index({ userId: 1, createdAt: -1 });
submissionSchema.index({ courseId: 1, status: 1 });

export const SubmissionModel: mongoose.Model<SubmissionDocument> =
  (mongoose.models.Submission as mongoose.Model<SubmissionDocument> | undefined) ??
  mongoose.model<SubmissionDocument>('Submission', submissionSchema, 'submissions');
