import type {
  VideoAnalysisSummary,
  VideoLearningProgress,
  VideoTutorChatMessage,
} from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface VideoAnalysisCacheDocument extends Document {
  videoId: string;
  analysis: VideoAnalysisSummary;
  createdAt: Date;
  updatedAt: Date;
}

const videoAnalysisCacheSchema = new Schema<VideoAnalysisCacheDocument>(
  {
    videoId: { type: String, required: true, unique: true, index: true },
    analysis: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

export const VideoAnalysisCacheModel: mongoose.Model<VideoAnalysisCacheDocument> =
  (mongoose.models.VideoAnalysisCache as mongoose.Model<VideoAnalysisCacheDocument> | undefined) ??
  mongoose.model<VideoAnalysisCacheDocument>(
    'VideoAnalysisCache',
    videoAnalysisCacheSchema,
    'videoAnalysisCaches',
  );

export interface VideoLearningProgressDocument extends Document {
  userId: string;
  videoId: string;
  lastTimestampSeconds: number;
  durationSeconds: number;
  completedTopicIds: string[];
  chatHistory: VideoTutorChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const chatMessageSchema = new Schema<VideoTutorChatMessage>(
  {
    id: { type: String, required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    timestampSeconds: { type: Number, required: true },
    timestampLabel: { type: String, required: true },
    mode: { type: String, required: false },
    selectedTopicTitle: { type: String, required: false },
    createdAt: { type: String, required: true },
  },
  { _id: false },
);

const videoLearningProgressSchema = new Schema<VideoLearningProgressDocument>(
  {
    userId: { type: String, required: true, index: true },
    videoId: { type: String, required: true, index: true },
    lastTimestampSeconds: { type: Number, default: 0 },
    durationSeconds: { type: Number, default: 0 },
    completedTopicIds: { type: [String], default: [] },
    chatHistory: { type: [chatMessageSchema], default: [] },
  },
  { timestamps: true },
);

videoLearningProgressSchema.index({ userId: 1, videoId: 1 }, { unique: true });

export const VideoLearningProgressModel: mongoose.Model<VideoLearningProgressDocument> =
  (mongoose.models.VideoLearningProgress as
    mongoose.Model<VideoLearningProgressDocument> | undefined) ??
  mongoose.model<VideoLearningProgressDocument>(
    'VideoLearningProgress',
    videoLearningProgressSchema,
    'videoLearningProgress',
  );

export type { VideoLearningProgress };
