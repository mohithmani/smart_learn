import { MEETING_PROVIDERS, type MeetingProvider } from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface MeetingDocument extends Document {
  title: string;
  courseId: string | null;
  hostUserId: string;
  provider: MeetingProvider;
  scheduledAt: string;
  durationMinutes: number;
  waitingRoomEnabled: boolean;
  screenSharingAllowed: boolean;
  recordingEnabled: boolean;
  externalSpaceId: string | null;
  joinUrl: string | null;
  createdAt: Date;
}

const meetingSchema = new Schema<MeetingDocument>(
  {
    title: { type: String, required: true, trim: true },
    courseId: { type: String, default: null, index: true },
    hostUserId: { type: String, required: true, index: true },
    provider: { type: String, enum: MEETING_PROVIDERS, default: 'livekit' },
    scheduledAt: { type: String, required: true },
    durationMinutes: { type: Number, default: 60 },
    waitingRoomEnabled: { type: Boolean, default: true },
    screenSharingAllowed: { type: Boolean, default: true },
    recordingEnabled: { type: Boolean, default: false },
    externalSpaceId: { type: String, default: null },
    joinUrl: { type: String, default: null },
  },
  { timestamps: true },
);

export const MeetingModel: mongoose.Model<MeetingDocument> =
  (mongoose.models.Meeting as mongoose.Model<MeetingDocument> | undefined) ??
  mongoose.model<MeetingDocument>('Meeting', meetingSchema, 'meetings');
