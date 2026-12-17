import { MASTERY_TRENDS, type MasteryTrend } from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface MasteryRecordDocument extends Document {
  learnerId: string;
  conceptId: string;
  conceptName: string;
  masteryScore: number;
  confidence: number;
  trend: MasteryTrend;
  lastAssessedAt: string;
  evidence: Schema.Types.Mixed;
  recommendationReason: string;
  reassessmentRequested: boolean;
  reassessmentReason?: string;
  history: Schema.Types.Mixed;
  updatedAt: Date;
}

const masterySchema = new Schema<MasteryRecordDocument>(
  {
    learnerId: { type: String, required: true },
    conceptId: { type: String, required: true },
    conceptName: { type: String, required: true },
    masteryScore: { type: Number, required: true, min: 0, max: 100 },
    confidence: { type: Number, required: true, min: 0, max: 1 },
    trend: { type: String, enum: MASTERY_TRENDS, default: 'initial' },
    lastAssessedAt: { type: String, required: true },
    evidence: { type: Schema.Types.Mixed, default: [] },
    recommendationReason: { type: String, required: true },
    reassessmentRequested: { type: Boolean, default: false },
    reassessmentReason: { type: String, default: undefined },
    history: { type: Schema.Types.Mixed, default: [] },
  },
  { timestamps: true },
);

masterySchema.index({ learnerId: 1, conceptId: 1 }, { unique: true });

export const MasteryModel: mongoose.Model<MasteryRecordDocument> =
  (mongoose.models.MasteryRecord as mongoose.Model<MasteryRecordDocument> | undefined) ??
  mongoose.model<MasteryRecordDocument>('MasteryRecord', masterySchema, 'masteryRecords');
