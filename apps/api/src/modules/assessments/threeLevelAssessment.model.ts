import type {
  ThreeLevelDifficulty,
  ThreeLevelFinalReport,
  ThreeLevelLevelState,
  ThreeLevelSessionStatus,
} from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface ThreeLevelAssessmentDocument extends Document {
  sessionId: string;
  userId: string;
  domainId: string;
  specializationId: string;
  specializationName: string;
  selectedConceptIds: string[];
  additionalKnowledge: string;
  weeklyHours: number;
  status: ThreeLevelSessionStatus;
  currentLevel: ThreeLevelDifficulty;
  currentQuestionIndex: number;
  levels: {
    easy: ThreeLevelLevelState;
    medium: ThreeLevelLevelState;
    difficult: ThreeLevelLevelState;
  };
  finalReport?: ThreeLevelFinalReport;
  generatedRoadmapId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const threeLevelAssessmentSchema = new Schema<ThreeLevelAssessmentDocument>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    domainId: { type: String, required: true },
    specializationId: { type: String, required: true, index: true },
    specializationName: { type: String, required: true },
    selectedConceptIds: { type: [String], default: [] },
    additionalKnowledge: { type: String, default: '' },
    weeklyHours: { type: Number, default: 8 },
    status: { type: String, required: true },
    currentLevel: { type: String, required: true },
    currentQuestionIndex: { type: Number, default: 0 },
    levels: { type: Schema.Types.Mixed, required: true },
    finalReport: { type: Schema.Types.Mixed, default: undefined },
    generatedRoadmapId: { type: String, default: undefined },
  },
  { timestamps: true },
);

threeLevelAssessmentSchema.index({ userId: 1, specializationId: 1, updatedAt: -1 });

export const ThreeLevelAssessmentModel: mongoose.Model<ThreeLevelAssessmentDocument> =
  (mongoose.models.ThreeLevelAssessment as
    mongoose.Model<ThreeLevelAssessmentDocument> | undefined) ??
  mongoose.model<ThreeLevelAssessmentDocument>(
    'ThreeLevelAssessment',
    threeLevelAssessmentSchema,
    'threeLevelAssessments',
  );
