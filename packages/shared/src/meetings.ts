import { z } from 'zod';

export const MEETING_PROVIDERS = ['livekit', 'google_meet'] as const;
export type MeetingProvider = (typeof MEETING_PROVIDERS)[number];

export const createMeetingSchema = z.object({
  title: z.string().trim().min(3).max(160),
  courseId: z.string().trim().optional().nullable(),
  provider: z.enum(MEETING_PROVIDERS).default('livekit'),
  scheduledAt: z.string().min(4),
  durationMinutes: z.coerce.number().int().min(10).max(240).default(60),
  waitingRoomEnabled: z.boolean().default(true),
  screenSharingAllowed: z.boolean().default(true),
  recordingEnabled: z.boolean().default(false),
});

export const joinMeetingTokenSchema = z.object({
  recordingConsent: z.boolean().default(false),
});

export interface MeetingRecord {
  id: string;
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
  createdAt: string;
}

export type CreateMeetingInput = z.infer<typeof createMeetingSchema>;
export type JoinMeetingTokenInput = z.infer<typeof joinMeetingTokenSchema>;
