import mongoose, { Schema, type Document } from 'mongoose';

export interface ResourceDocument extends Document {
  title: string;
  url: string;
  publisher: string;
  retrievedAt: string;
  excerpt: string;
  courseId: string | null;
  conceptId: string | null;
  approved: boolean;
  embedding: number[];
  createdAt: Date;
}

const resourceSchema = new Schema<ResourceDocument>(
  {
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    publisher: { type: String, required: true, trim: true },
    retrievedAt: { type: String, required: true },
    excerpt: { type: String, required: true },
    courseId: { type: String, default: null, index: true },
    conceptId: { type: String, default: null, index: true },
    approved: { type: Boolean, default: true, index: true },
    embedding: { type: [Number], default: [] },
  },
  { timestamps: true },
);

export const ResourceModel: mongoose.Model<ResourceDocument> =
  (mongoose.models.Resource as mongoose.Model<ResourceDocument> | undefined) ??
  mongoose.model<ResourceDocument>('Resource', resourceSchema, 'resources');
