import { TRANSCRIPT_PROVENANCE, type TranscriptProvenance } from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface VideoDocument extends Document {
  videoId: string;
  title: string;
  channelTitle: string;
  durationLabel: string;
  attribution: string;
  relevanceRationale: string;
  courseId: string | null;
  transcriptProvenance: TranscriptProvenance;
  authorizedTranscriptSegments: Schema.Types.Mixed;
  createdAt: Date;
}

const videoSchema = new Schema<VideoDocument>(
  {
    videoId: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true },
    channelTitle: { type: String, required: true },
    durationLabel: { type: String, default: 'Unknown' },
    attribution: { type: String, required: true },
    relevanceRationale: { type: String, required: true },
    courseId: { type: String, default: null, index: true },
    transcriptProvenance: { type: String, enum: TRANSCRIPT_PROVENANCE, default: 'none' },
    authorizedTranscriptSegments: { type: Schema.Types.Mixed, default: [] },
  },
  { timestamps: true },
);

export const VideoModel: mongoose.Model<VideoDocument> =
  (mongoose.models.Video as mongoose.Model<VideoDocument> | undefined) ??
  mongoose.model<VideoDocument>('Video', videoSchema, 'videos');
