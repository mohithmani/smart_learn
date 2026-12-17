import mongoose, { Schema, type Document } from 'mongoose';

export interface RoadmapDocument extends Document {
  userId: string;
  courseId: string;
  goal: string;
  weeklyHours: number;
  version: number;
  items: Schema.Types.Mixed;
  createdAt: Date;
  updatedAt: Date;
}

const roadmapSchema = new Schema<RoadmapDocument>(
  {
    userId: { type: String, required: true },
    courseId: { type: String, required: true },
    goal: { type: String, required: true },
    weeklyHours: { type: Number, required: true },
    version: { type: Number, required: true, default: 1 },
    items: { type: Schema.Types.Mixed, default: [] },
  },
  { timestamps: true },
);

roadmapSchema.index({ userId: 1, createdAt: -1 });
roadmapSchema.index({ courseId: 1, userId: 1, version: -1 });

export const RoadmapModel: mongoose.Model<RoadmapDocument> =
  (mongoose.models.Roadmap as mongoose.Model<RoadmapDocument> | undefined) ??
  mongoose.model<RoadmapDocument>('Roadmap', roadmapSchema, 'roadmaps');
