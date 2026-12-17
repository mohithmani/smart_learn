import mongoose, { Schema, type Document } from 'mongoose';

export interface DailyCodingRoutineDocument extends Document {
  userId: string;
  platformConnections: Schema.Types.Mixed;
  targets: Schema.Types.Mixed;
  todayLog: Schema.Types.Mixed;
  updatedAt: Date;
}

const dailyCodingRoutineSchema = new Schema<DailyCodingRoutineDocument>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    platformConnections: { type: Schema.Types.Mixed, default: [] },
    targets: { type: Schema.Types.Mixed, default: [] },
    todayLog: { type: Schema.Types.Mixed, default: [] },
  },
  { timestamps: true },
);

export const DailyCodingRoutineModel: mongoose.Model<DailyCodingRoutineDocument> =
  (mongoose.models.DailyCodingRoutine as mongoose.Model<DailyCodingRoutineDocument> | undefined) ??
  mongoose.model<DailyCodingRoutineDocument>(
    'DailyCodingRoutine',
    dailyCodingRoutineSchema,
    'dailyCodingRoutines',
  );

export interface StudentAchievementsDocument extends Document {
  userId: string;
  platformConnections: Schema.Types.Mixed;
  eventPlatformConnections: Schema.Types.Mixed;
  internshipPlatformConnections: Schema.Types.Mixed;
  hackathons: Schema.Types.Mixed;
  eventsAndCompetitions: Schema.Types.Mixed;
  internships: Schema.Types.Mixed;
  updatedAt: Date;
}

const studentAchievementsSchema = new Schema<StudentAchievementsDocument>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    platformConnections: { type: Schema.Types.Mixed, default: [] },
    eventPlatformConnections: { type: Schema.Types.Mixed, default: [] },
    internshipPlatformConnections: { type: Schema.Types.Mixed, default: [] },
    hackathons: { type: Schema.Types.Mixed, default: [] },
    eventsAndCompetitions: { type: Schema.Types.Mixed, default: [] },
    internships: { type: Schema.Types.Mixed, default: [] },
  },
  { timestamps: true },
);

export const StudentAchievementsModel: mongoose.Model<StudentAchievementsDocument> =
  (mongoose.models.StudentAchievements as
    mongoose.Model<StudentAchievementsDocument> | undefined) ??
  mongoose.model<StudentAchievementsDocument>(
    'StudentAchievements',
    studentAchievementsSchema,
    'studentAchievements',
  );
