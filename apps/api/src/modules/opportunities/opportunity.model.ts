import { OPPORTUNITY_KINDS, type OpportunityKind } from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface OpportunityDocument extends Document {
  title: string;
  kind: OpportunityKind;
  provider: string;
  officialUrl: string;
  eligibility: string;
  streamId: string | null;
  postedAt: string;
  expiresAt: string;
  createdAt: Date;
}

const opportunitySchema = new Schema<OpportunityDocument>(
  {
    title: { type: String, required: true, trim: true },
    kind: { type: String, enum: OPPORTUNITY_KINDS, required: true, index: true },
    provider: { type: String, required: true },
    officialUrl: { type: String, required: true },
    eligibility: { type: String, required: true },
    streamId: { type: String, default: null, index: true },
    postedAt: { type: String, required: true },
    expiresAt: { type: String, required: true, index: true },
  },
  { timestamps: true },
);

export const OpportunityModel: mongoose.Model<OpportunityDocument> =
  (mongoose.models.Opportunity as mongoose.Model<OpportunityDocument> | undefined) ??
  mongoose.model<OpportunityDocument>('Opportunity', opportunitySchema, 'opportunities');

export interface MindTrainingProgressDocument extends Document {
  userId: string;
  videoId: string;
  watchedCompleted: boolean;
  completedAt?: string;
  reflectionAnswers: Record<string, string>;
  updatedAt: Date;
}

const mindTrainingProgressSchema = new Schema<MindTrainingProgressDocument>(
  {
    userId: { type: String, required: true, index: true },
    videoId: { type: String, required: true },
    watchedCompleted: { type: Boolean, default: false },
    completedAt: { type: String, default: undefined },
    reflectionAnswers: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);
mindTrainingProgressSchema.index({ userId: 1, videoId: 1 }, { unique: true });

export const MindTrainingProgressModel: mongoose.Model<MindTrainingProgressDocument> =
  (mongoose.models.MindTrainingProgress as
    mongoose.Model<MindTrainingProgressDocument> | undefined) ??
  mongoose.model<MindTrainingProgressDocument>(
    'MindTrainingProgress',
    mindTrainingProgressSchema,
    'mindTrainingProgress',
  );

export interface StudentOpportunityStateDocument extends Document {
  studentId: string;
  preferredSpecialization: string;
  preferredCategories: string[];
  savedOpportunityIds: string[];
  interestedOpportunityIds: string[];
  registeredOpportunityIds: string[];
  searchHistory: Schema.Types.Mixed;
  recommendationHistory: Schema.Types.Mixed;
  updatedAt: Date;
}

const studentOpportunityStateSchema = new Schema<StudentOpportunityStateDocument>(
  {
    studentId: { type: String, required: true, unique: true, index: true },
    preferredSpecialization: { type: String, default: 'spec-cs-mern' },
    preferredCategories: { type: [String], default: [] },
    savedOpportunityIds: { type: [String], default: [] },
    interestedOpportunityIds: { type: [String], default: [] },
    registeredOpportunityIds: { type: [String], default: [] },
    searchHistory: { type: Schema.Types.Mixed, default: [] },
    recommendationHistory: { type: Schema.Types.Mixed, default: [] },
  },
  { timestamps: true },
);

export const StudentOpportunityStateModel: mongoose.Model<StudentOpportunityStateDocument> =
  (mongoose.models.StudentOpportunityState as
    mongoose.Model<StudentOpportunityStateDocument> | undefined) ??
  mongoose.model<StudentOpportunityStateDocument>(
    'StudentOpportunityState',
    studentOpportunityStateSchema,
    'studentOpportunityStates',
  );

export interface StudentCodingPracticeStateDocument extends Document {
  studentId: string;
  savedChallengeIds: string[];
  attemptedChallengeIds: string[];
  completedChallengeIds: string[];
  practiceHistory: Schema.Types.Mixed;
  updatedAt: Date;
}

const studentCodingPracticeStateSchema = new Schema<StudentCodingPracticeStateDocument>(
  {
    studentId: { type: String, required: true, unique: true, index: true },
    savedChallengeIds: { type: [String], default: [] },
    attemptedChallengeIds: { type: [String], default: [] },
    completedChallengeIds: { type: [String], default: [] },
    practiceHistory: { type: Schema.Types.Mixed, default: [] },
  },
  { timestamps: true },
);

export const StudentCodingPracticeStateModel: mongoose.Model<StudentCodingPracticeStateDocument> =
  (mongoose.models.StudentCodingPracticeState as
    mongoose.Model<StudentCodingPracticeStateDocument> | undefined) ??
  mongoose.model<StudentCodingPracticeStateDocument>(
    'StudentCodingPracticeState',
    studentCodingPracticeStateSchema,
    'studentCodingPracticeStates',
  );
